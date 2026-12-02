// HackerEarth: public events feed (the one their browser extension uses). robots.txt allows it.
import { fetchJson } from "../http.ts";
import { classifyOrganizer } from "../organizer.ts";
import type { Candidate, SourceResult } from "../types.ts";

const API = "https://www.hackerearth.com/chrome-extension/events/";

/* eslint-disable @typescript-eslint/no-explicit-any */
type Raw = Record<string, any>;

export async function fetchHackerEarth(): Promise<SourceResult> {
  try {
    const json = await fetchJson<{ response: Raw[] }>(API);
    return { source: "hackerearth", candidates: json.response.map(mapHackerEarth) };
  } catch (err) {
    return { source: "hackerearth", candidates: [], error: String(err) };
  }
}

export function mapHackerEarth(r: Raw): Candidate {
  const url = String(r.url ?? "");
  const kind = /\/hackathon\//.test(url) ? "hackathon" : /\/competitive\//.test(url) ? "competitive" : String(r.challenge_type ?? "");
  const organizer = r.is_hackerearth ? "HackerEarth" : orgFromUrl(url);
  const endIso = r.end_utc_tz ? new Date(String(r.end_utc_tz).replace(" ", "T")).toISOString() : "";
  return {
    id: `hackerearth:${url.replace(/\/$/, "").split("/").pop()}`,
    title: String(r.title ?? "").trim(),
    organizer,
    organizerKind: classifyOrganizer(organizer).kind === "community" ? "company" : classifyOrganizer(organizer).kind,
    type: /data|machine learning|analytics/i.test(`${r.title} ${r.challenge_type}`) ? "data" : "hackathon",
    eligibility: r.college
      ? { students: true, working: false, label: "Students" }
      : { students: true, working: true, label: "Open to all" },
    mode: "online",
    team: { min: 1, max: kind === "hackathon" ? 4 : 1 },
    prize: {},
    fee: { paid: false },
    // HackerEarth hackathons take submissions until the end; the end is the effective deadline.
    deadline: endIso,
    eventEnd: endIso || undefined,
    officialUrl: url,
    source: "hackerearth",
    tags: [String(r.challenge_type ?? "")].filter(Boolean),
    signals: {
      source: "hackerearth",
      keywords: [kind, String(r.challenge_type ?? ""), String(r.description ?? "").slice(0, 300)],
      sourceManaged: Boolean(r.is_hackerearth),
      rawKind: kind,
    },
  };
}

function orgFromUrl(url: string): string {
  // Sponsored hackathons live at /challenges/hackathon/<slug>/; the slug often starts with the company.
  const slug = url.replace(/\/$/, "").split("/").pop() ?? "";
  const first = slug.split("-")[0];
  return first ? first.charAt(0).toUpperCase() + first.slice(1) : "";
}
