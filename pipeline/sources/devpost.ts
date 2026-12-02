// Devpost: global hackathons. We keep online ones and those held in India. robots.txt allows all.
import { fetchJson, sleep } from "../http.ts";
import { classifyOrganizer } from "../organizer.ts";
import type { Candidate, SourceResult } from "../types.ts";

const API = "https://devpost.com/api/hackathons";
const MAX_PAGES = 25;

/* eslint-disable @typescript-eslint/no-explicit-any */
type Raw = Record<string, any>;

export async function fetchDevpost(): Promise<SourceResult> {
  const out: Raw[] = [];
  try {
    for (let page = 1; page <= MAX_PAGES; page++) {
      const json = await fetchJson<{ hackathons: Raw[]; meta: { total_count: number; per_page: number } }>(
        `${API}?status[]=upcoming&status[]=open&page=${page}`,
      );
      out.push(...json.hackathons);
      if (page * json.meta.per_page >= json.meta.total_count || json.hackathons.length === 0) break;
      await sleep(1000);
    }
  } catch (err) {
    return { source: "devpost", candidates: [], error: String(err) };
  }
  return { source: "devpost", candidates: out.map((r) => mapDevpost(r)) };
}

export function mapDevpost(r: Raw, now = new Date()): Candidate {
  const location = String(r.displayed_location?.location ?? "");
  const online = /online/i.test(location) || r.displayed_location?.icon === "globe";
  const themes: string[] = (r.themes ?? []).map((t: Raw) => t.name);
  const organizer = String(r.organization_name ?? "").trim();
  const amount = parseMoney(String(r.prize_amount ?? ""));
  return {
    id: `devpost:${r.id}`,
    title: String(r.title ?? "").trim(),
    organizer,
    organizerKind: classifyOrganizer(organizer).kind === "community" ? "company" : classifyOrganizer(organizer).kind,
    type: themes.some((t) => /data science|data analy|analytics|visuali[sz]ation/i.test(t)) ? "data" : "hackathon",
    eligibility: { students: true, working: true, label: "Open to all · country rules apply" },
    mode: online ? "online" : "offline",
    city: online ? undefined : location.split(",")[0] || undefined,
    team: { min: 1, max: 4 },
    prize: amount ? { amount, currency: "USD" } : { text: r.prizes_counts?.other ? "Non-cash prizes" : undefined },
    fee: { paid: false },
    ...devpostDeadline(String(r.submission_period_dates ?? ""), now),
    officialUrl: String(r.url ?? ""),
    source: "devpost",
    registrations: typeof r.registrations_count === "number" ? r.registrations_count : undefined,
    tags: themes.slice(0, 5),
    signals: {
      source: "devpost",
      keywords: ["hackathon", ...themes],
      sourceManaged: Boolean(r.managed_by_devpost_badge),
      sourceVerified: Boolean(r.featured),
      inviteOnly: Boolean(r.invite_only),
      country: online ? undefined : /india/i.test(location) ? "India" : location.split(",").pop()?.trim(),
      rawKind: r.open_state,
    },
  };
}

function parseMoney(s: string): number | undefined {
  const m = s.replace(/<[^>]+>/g, "").match(/[\d,]+/);
  if (!m) return undefined;
  const n = Number(m[0].replace(/,/g, ""));
  return n > 0 ? n : undefined;
}

const MONTHS: Record<string, number> = { Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5, Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11 };

/**
 * "Oct 30 - Dec 04, 2026" or "Dec 28, 2026 - Jan 05, 2027". Devpost gives only the date, so we use
 * the start of that day in UTC: conservative, never later than the real close.
 */
export function devpostDeadline(range: string, now = new Date()): { deadline: string; deadlineApprox: true } | { deadline: "" } {
  const [startPart = "", endPart = ""] = range.split(/\s+[-–]\s+/).map((s) => s.trim());
  const start = startPart.match(/^([A-Z][a-z]{2})\s+\d{1,2}/);
  // End is "Dec 18, 2026", "Dec 18" or, when in the same month as the start, just "07, 2026".
  const m = (endPart || startPart).match(/^(?:([A-Z][a-z]{2})\s+)?(\d{1,2})(?:,\s*(\d{4}))?$/);
  const month = m?.[1] ?? start?.[1];
  if (!m || !month || MONTHS[month] === undefined) return { deadline: "" };
  let year = m[3] ? Number(m[3]) : now.getUTCFullYear();
  if (!m[3]) {
    // No year on the end date: pick the next occurrence.
    const guess = Date.UTC(year, MONTHS[month], Number(m[2]));
    if (guess < now.getTime() - 86400000) year += 1;
  }
  return { deadline: new Date(Date.UTC(year, MONTHS[month], Number(m[2]))).toISOString(), deadlineApprox: true };
}
