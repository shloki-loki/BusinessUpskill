// Collector entry point. Run with: node pipeline/run.ts  [--no-linkcheck]
// Writes data/competitions.json (what the site shows) and data/pipeline-report.json (what was left out, and why).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { SOURCE_LABEL, type Competition, type CompetitionsFile, type PipelineReport, type SourceId } from "../lib/competition.ts";
import { checkLink, mapPool } from "./http.ts";
import { processCandidates } from "./process.ts";
import { fetchDevfolio } from "./sources/devfolio.ts";
import { fetchDevpost } from "./sources/devpost.ts";
import { fetchHackerEarth } from "./sources/hackerearth.ts";
import { fetchUnstop } from "./sources/unstop.ts";
import type { Rejection } from "./types.ts";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DATA = join(ROOT, "data", "competitions.json");
const REPORT = join(ROOT, "data", "pipeline-report.json");
/** Re-check a listing's link if the last check is older than this. */
const RECHECK_MS = 20 * 60 * 60 * 1000;
/** Refuse to publish if the count falls by more than this share: almost certainly a broken source, not a quiet week. */
const MAX_DROP = 0.6;

async function main() {
  const now = new Date();
  const linkcheck = !process.argv.includes("--no-linkcheck");
  const prevFile: CompetitionsFile | null = existsSync(DATA) ? JSON.parse(readFileSync(DATA, "utf8")) : null;
  const previous = new Map((prevFile?.competitions ?? []).map((c) => [c.id, c]));

  const results = await Promise.all([fetchUnstop(), fetchDevfolio(), fetchDevpost(), fetchHackerEarth()]);

  const candidates = results.flatMap((r) => r.candidates);
  const { published, rejected } = processCandidates(candidates, now, previous);

  // A source that failed this run keeps its previous listings (still dropped once their deadline passes).
  const failed = new Set(results.filter((r) => r.error).map((r) => r.source));
  for (const c of previous.values()) {
    if (failed.has(c.source) && Date.parse(c.deadline) > now.getTime()) published.push(c);
  }

  const finalList: Competition[] = [];
  const dead: Rejection[] = [];
  if (linkcheck) {
    const checked = await mapPool(published, 6, async (c) => {
      const fresh = c.lastCheckedAt && now.getTime() - Date.parse(c.lastCheckedAt) < RECHECK_MS;
      if (fresh) return { c, alive: true, checkedAt: c.lastCheckedAt };
      return { c, alive: (await checkLink(c.officialUrl)) !== "dead", checkedAt: now.toISOString() };
    });
    for (const { c, alive, checkedAt } of checked) {
      if (alive) finalList.push({ ...c, lastCheckedAt: checkedAt });
      else dead.push({ id: c.id, title: c.title, reason: "link_dead" });
    }
  } else {
    // Fast local runs never claim a link check that did not happen.
    finalList.push(...published);
  }
  finalList.sort((a, b) => Date.parse(a.deadline) - Date.parse(b.deadline));

  const allRejected = [...rejected, ...dead];
  const byReason: Record<string, number> = {};
  for (const r of allRejected) byReason[r.reason] = (byReason[r.reason] ?? 0) + 1;

  const sources = (Object.keys(SOURCE_LABEL) as SourceId[]).map((id) => {
    const r = results.find((x) => x.source === id);
    return {
      id,
      label: SOURCE_LABEL[id],
      fetched: r?.candidates.length ?? 0,
      published: finalList.filter((c) => c.source === id).length,
      ok: !r?.error,
    };
  });

  const report: PipelineReport = {
    generatedAt: now.toISOString(),
    fetched: candidates.length,
    published: finalList.length,
    rejected: allRejected,
    rejectedByReason: byReason,
    sourceErrors: results.filter((r) => r.error).map((r) => ({ source: r.source, error: r.error! })),
  };

  console.log(`Fetched ${candidates.length} · published ${finalList.length} · rejected ${allRejected.length}`);
  console.log("Rejected by reason:", byReason);
  for (const s of sources) console.log(`  ${s.label.padEnd(12)} fetched ${String(s.fetched).padStart(4)}  published ${String(s.published).padStart(4)}  ${s.ok ? "ok" : "FAILED"}`);

  const prevCount = prevFile?.competitions.length ?? 0;
  if (prevCount > 50 && finalList.length < prevCount * (1 - MAX_DROP)) {
    console.error(`Refusing to publish: ${finalList.length} listings vs ${prevCount} last run. Keeping the previous file.`);
    process.exit(1);
  }

  mkdirSync(dirname(DATA), { recursive: true });
  const file: CompetitionsFile = { generatedAt: now.toISOString(), sources, competitions: finalList };
  // One listing per line: compact for the site, readable as a git diff.
  const body = file.competitions.map((c) => "  " + JSON.stringify(c)).join(",\n");
  writeFileSync(
    DATA,
    `{"generatedAt":${JSON.stringify(file.generatedAt)},"sources":${JSON.stringify(file.sources)},"competitions":[\n${body}\n]}\n`,
  );
  writeFileSync(REPORT, JSON.stringify(report, null, 1) + "\n");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
