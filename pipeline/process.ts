// Pure step: raw candidates in, published listings + rejections out. No network, so it is fully testable.
import type { Competition } from "../lib/competition.ts";
import { hardCheck, trustReasons } from "./checks.ts";
import { classifyField, rolesFor } from "./classify.ts";
import { dedupe } from "./dedupe.ts";
import { writeSummary } from "./summary.ts";
import type { Candidate, Rejection } from "./types.ts";

export function processCandidates(
  candidates: Candidate[],
  now: Date,
  previous: Map<string, Competition> = new Map(),
): { published: Competition[]; rejected: Rejection[] } {
  const rejected: Rejection[] = [];
  const passed: Competition[] = [];
  const nowIso = now.toISOString();

  for (const c of candidates) {
    const reason = hardCheck(c, now);
    if (reason) {
      rejected.push({ id: c.id, title: c.title, reason });
      continue;
    }
    const trust = trustReasons(c);
    if (!trust) {
      rejected.push({ id: c.id, title: c.title, reason: "low_signal_organizer" });
      continue;
    }
    const field = classifyField(c);
    const prev = previous.get(c.id);
    const rest: Omit<Candidate, "signals"> & { signals?: unknown } = { ...c };
    delete rest.signals;
    passed.push({
      ...(rest as Omit<Candidate, "signals">),
      field,
      roles: rolesFor(c, field),
      summary: writeSummary(c, field),
      trust,
      firstSeenAt: prev?.firstSeenAt ?? nowIso,
      lastCheckedAt: prev?.lastCheckedAt ?? "",
    });
  }

  const { kept, dropped } = dedupe(passed);
  for (const d of dropped) rejected.push({ id: d.id, title: d.title, reason: "duplicate" });
  kept.sort((a, b) => Date.parse(a.deadline) - Date.parse(b.deadline));
  return { published: kept, rejected };
}
