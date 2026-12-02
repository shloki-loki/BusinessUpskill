// Devfolio: India's main hackathon platform. robots.txt allows everything.
import { fetchJson, sleep } from "../http.ts";
import { classifyOrganizer } from "../organizer.ts";
import type { Candidate, SourceResult } from "../types.ts";

const API = "https://api.devfolio.co/api/search/hackathons";
const PAGE = 50;

/* eslint-disable @typescript-eslint/no-explicit-any */
type Raw = Record<string, any>;

export async function fetchDevfolio(): Promise<SourceResult> {
  const out: Raw[] = [];
  try {
    for (let from = 0; from < 500; from += PAGE) {
      const json = await fetchJson<{ hits: { total: { value: number }; hits: { _source: Raw }[] } }>(API, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ type: "application_open", from, size: PAGE }),
      });
      out.push(...json.hits.hits.map((h) => h._source));
      if (from + PAGE >= json.hits.total.value) break;
      await sleep(1000);
    }
  } catch (err) {
    return { source: "devfolio", candidates: [], error: String(err) };
  }
  return { source: "devfolio", candidates: out.map(mapDevfolio) };
}

export function mapDevfolio(r: Raw): Candidate {
  const setting: Raw = r.hackathon_setting ?? {};
  const organizer = devfolioOrganizer(r);
  const feeFaq: Raw | undefined = (r.hackathon_faqs ?? []).find((f: Raw) => /fee|cost|charge|pay/i.test(f.question ?? ""));
  const paid = feeFaq ? !/^\s*(no|free|zero|nil|none|there is no)/i.test(String(feeFaq.answer ?? "")) : false;
  const themes: string[] = (r.themes ?? []).map((t: Raw) => t.name).filter(Boolean);
  const prizeCount = (r.prizes ?? []).length;
  const isOnline = Boolean(r.is_online);
  return {
    id: `devfolio:${r.uuid}`,
    title: String(r.name ?? "").trim(),
    organizer: organizer.name,
    organizerKind: organizer.kind,
    type: themes.some((t) => /data science|data analy|analytics|visuali[sz]ation/i.test(t)) ? "data" : "hackathon",
    eligibility: { students: true, working: true, label: "Open to all · check rules on site" },
    mode: isOnline ? (r.apply_mode === "both" && r.city ? "hybrid" : "online") : "offline",
    city: r.city || undefined,
    state: r.state || undefined,
    team: { min: Number(r.team_min) || 1, max: Number(r.team_size) || Number(r.team_min) || 1 },
    prize: { text: prizeCount ? `${prizeCount} prize${prizeCount > 1 ? "s" : ""} listed` : undefined },
    fee: { paid, note: paid ? "Organizer mentions a fee" : undefined },
    deadline: setting.reg_ends_at ? new Date(setting.reg_ends_at).toISOString() : "",
    eventEnd: r.ends_at ? new Date(r.ends_at).toISOString() : undefined,
    officialUrl: `https://${r.slug}.devfolio.co/`,
    source: "devfolio",
    registrations: typeof r.participants_count === "number" ? r.participants_count : undefined,
    tags: themes.slice(0, 5),
    signals: {
      source: "devfolio",
      keywords: ["hackathon", ...themes, String(r.tagline ?? "")],
      sourceVerified: r.verified === true,
      inviteOnly: Boolean(r.private),
      country: isOnline ? undefined : r.country || undefined,
      rawKind: r.type,
    },
  };
}

function devfolioOrganizer(r: Raw): { name: string; kind: ReturnType<typeof classifyOrganizer>["kind"] } {
  if (r.hosted_by?.name) {
    const name = String(r.hosted_by.name);
    return { name, kind: classifyOrganizer(name).kind };
  }
  // Venue line usually starts with the host college: "Dayananda Sagar College of Engineering, ..."
  const venue = String(r.location ?? "").split(",")[0].trim();
  if (venue && classifyOrganizer(venue).kind === "college") return { name: venue, kind: "college" };
  // Otherwise the first sponsor that is not Devfolio itself is usually the host.
  for (const tier of r.sponsor_tiers ?? []) {
    for (const s of tier.sponsors ?? []) {
      const n = s.company?.name ?? s.name;
      if (n && !/devfolio/i.test(n) && classifyOrganizer(n).recognised) return { name: n, kind: classifyOrganizer(n).kind };
    }
  }
  return { name: r.verified ? "Independent organisers (Devfolio-verified)" : "", kind: "community" };
}
