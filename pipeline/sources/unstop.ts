// Unstop: India's largest competitions platform. robots.txt allows /api/public/* and /competitions/.
import type { CompetitionType, Mode } from "../../lib/competition.ts";
import { fetchJson, sleep } from "../http.ts";
import { classifyOrganizer, tidyName } from "../organizer.ts";
import type { Candidate, SourceResult } from "../types.ts";

const BASE = "https://unstop.com/api/public/opportunity/search-result";
const KINDS = ["competitions", "hackathons"] as const;
const PER_PAGE = 100;
const MAX_PAGES = 12;

/* eslint-disable @typescript-eslint/no-explicit-any */
type Raw = Record<string, any>;

export async function fetchUnstop(): Promise<SourceResult> {
  const seen = new Map<number, Raw>();
  try {
    for (const kind of KINDS) {
      for (let page = 1; page <= MAX_PAGES; page++) {
        const url = `${BASE}?opportunity=${kind}&page=${page}&per_page=${PER_PAGE}&oppstatus=open`;
        const json = await fetchJson<{ data: { data: Raw[]; last_page: number } }>(url);
        for (const item of json.data.data) seen.set(item.id, item);
        if (page >= json.data.last_page) break;
        await sleep(1200);
      }
    }
  } catch (err) {
    return { source: "unstop", candidates: [], error: String(err) };
  }
  return { source: "unstop", candidates: [...seen.values()].map(mapUnstop) };
}

export function mapUnstop(r: Raw): Candidate {
  const regn: Raw = r.regnRequirements ?? {};
  let elig: Raw = {};
  try {
    elig = typeof regn.eligibility === "string" ? JSON.parse(regn.eligibility) : regn.eligibility ?? {};
  } catch {
    elig = {};
  }
  const sector: string[] = elig.sector ?? [];
  const filterNames: string[] = (r.filters ?? []).filter((f: Raw) => f.type === "eligible").map((f: Raw) => f.name);
  const workfunctions: string[] = (r.workfunction ?? []).map((w: Raw) => w.name);
  const skills: string[] = (r.required_skills ?? []).map((s: Raw) => s.skill_name ?? s.skill).filter(Boolean);

  const students =
    sector.includes("students") || sector.includes("fresher") || sector.includes("all") || filterNames.some((f) => /student|graduate|fresher|all/i.test(f));
  const working =
    sector.includes("corporates") || sector.includes("all") || filterNames.some((f) => /experienced|professional/i.test(f));
  const schoolOnly = sector.length > 0 && sector.every((s) => s === "school");

  const organizerName = tidyName(r.organisation?.name ?? "");
  const org = classifyOrganizer(organizerName);

  const addr: Raw = r.address_with_country_logo ?? {};
  const prizes: Raw[] = r.prizes ?? [];
  const inr = prizes.filter((p) => p.currencyCode === "INR").reduce((s, p) => s + (Number(p.cash) || 0), 0);
  const usd = prizes.filter((p) => p.currencyCode === "USD").reduce((s, p) => s + (Number(p.cash) || 0), 0);
  const perks: string[] = [];
  if (prizes.some((p) => p.pre_placement_internship || p.pre_placement_opportunity)) perks.push("Pre-placement offers");
  if (prizes.some((p) => p.certificate)) perks.push("Certificates");

  return {
    id: `unstop:${r.id}`,
    title: String(r.title ?? "").trim(),
    organizer: organizerName,
    organizerKind: org.kind,
    type: unstopType(r, workfunctions),
    eligibility: { students, working, label: eligibilityLabel(students, working, sector) },
    mode: (["online", "offline", "hybrid"].includes(r.region) ? r.region : "online") as Mode,
    city: addr.city || undefined,
    state: addr.state || undefined,
    team: { min: Number(regn.min_team_size) || 1, max: Number(regn.max_team_size) || Number(regn.min_team_size) || 1 },
    prize:
      inr > 0
        ? { amount: inr, currency: "INR", text: perks.join(" · ") || undefined }
        : usd > 0
          ? { amount: usd, currency: "USD", text: perks.join(" · ") || undefined }
          : { text: perks.join(" · ") || undefined },
    fee: { paid: Boolean(r.isPaid), note: r.isPaid ? "Registration fee on Unstop" : undefined },
    deadline: toIso(regn.end_regn_dt ?? r.end_date),
    eventEnd: toIso(r.end_date) || undefined,
    officialUrl: String(r.seo_url ?? `https://unstop.com/${r.public_url}`),
    source: "unstop",
    registrations: typeof r.registerCount === "number" ? r.registerCount : undefined,
    tags: [...new Set([...workfunctions, ...skills.slice(0, 3)])].slice(0, 6),
    signals: {
      source: "unstop",
      keywords: [r.subtype ?? "", r.type ?? "", ...workfunctions, ...skills],
      schoolOnly,
      country: addr.country?.name ?? "India",
      rawKind: r.subtype || r.type,
    },
  };
}

function unstopType(r: Raw, workfunctions: string[]): CompetitionType {
  const sub: string = r.subtype ?? "";
  if (sub === "case_competition" || /\bcase (study )?(competition|challenge)\b/i.test(String(r.title ?? ""))) return "case";
  if (r.type === "quizzes" || workfunctions.includes("Quizzes & Treasure Hunt")) return "quiz";
  if (sub === "case_competition") return "case";
  if (sub === "innovation_challenge") return "innovation";
  if (r.type === "hackathons" || sub === "online_coding_challenge") {
    return workfunctions.some((w) => /data/i.test(w)) || /\bdata\b/i.test(r.title) ? "data" : "hackathon";
  }
  if (workfunctions.some((w) => /data analysis|data science/i.test(w))) return "data";
  const org = String(r.organisation?.name ?? "");
  const businessWork = workfunctions.some((w) =>
    /strategy|business|consult|marketing|finance|investment|founder|product|operations|supply chain|sales|sustainability|policy/i.test(w),
  );
  // A B-school contest only when the event itself is about business, not just hosted by a B-school.
  if (businessWork && /\b(IIM|management|business school|ISB|XLRI|FMS|MDI|SPJIMR|IIFT|NMIMS|TAPMI|SIBM|MICA|IMT|XIM)\b/i.test(org)) return "bschool";
  return "other";
}

function eligibilityLabel(students: boolean, working: boolean, sector: string[]): string {
  const parts: string[] = [];
  if (students) parts.push("Students");
  if (sector.includes("fresher")) parts.push("Freshers");
  if (working) parts.push("Working professionals");
  return parts.length ? parts.join(" · ") : "See eligibility on site";
}

function toIso(v: unknown): string {
  if (!v || typeof v !== "string") return "";
  // Unstop sometimes uses "2026-12-02 20:55:53 GMT+0530"
  const fixed = v.replace(/ GMT([+-]\d{2})(\d{2})$/, "$1:$2").replace(" ", "T");
  const d = new Date(fixed);
  return Number.isNaN(d.getTime()) ? "" : d.toISOString();
}
