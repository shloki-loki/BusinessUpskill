// Hard checks and trust rules. A listing is published only if it passes every rule here.
// The plain-English version of these rules lives in pipeline/RULES.md; keep the two in step.
import { classifyOrganizer } from "./organizer.ts";
import type { Candidate, RejectReason } from "./types.ts";

/** Registration must stay open at least this long after collection to be worth showing. */
const MIN_OPEN_MS = 2 * 60 * 60 * 1000;

const OFFICIAL_HOST: Record<Candidate["source"], (host: string) => boolean> = {
  unstop: (h) => h === "unstop.com",
  devfolio: (h) => h.endsWith(".devfolio.co"),
  devpost: (h) => h === "devpost.com" || h.endsWith(".devpost.com"),
  hackerearth: (h) => h === "www.hackerearth.com",
};

const NOT_COMPETITION_TITLE =
  /\b(webinar|workshop|masterclass|bootcamp|course|certification program|ambassador|mentorship program|internship|hiring drive|job fair|career fair|call for (papers|articles|proposals)|open mic|meetup|conference pass|registration desk)\b/i;
const NOT_COMPETITION_KIND = new Set(["workshops", "events", "webinars", "conferences"]);

export function hardCheck(c: Candidate, now: Date): RejectReason | null {
  if (!c.title) return "missing_title";
  if (!c.organizer) return "missing_organizer";
  if (NOT_COMPETITION_KIND.has(c.signals.rawKind ?? "") || NOT_COMPETITION_TITLE.test(c.title)) return "not_a_competition";

  const t = Date.parse(c.deadline);
  if (!c.deadline || Number.isNaN(t)) return "bad_deadline";
  if (t < now.getTime() + MIN_OPEN_MS) return "deadline_passed";

  let url: URL;
  try {
    url = new URL(c.officialUrl);
  } catch {
    return "url_not_official";
  }
  if (url.protocol !== "https:" || !OFFICIAL_HOST[c.source](url.hostname)) return "url_not_official";

  if (c.signals.inviteOnly) return "invite_only";
  if (c.signals.schoolOnly) return "school_only";
  if (c.signals.sameCollegeOnly) return "own_college_only";
  if (c.mode === "offline" && c.signals.country && !/india/i.test(c.signals.country)) return "outside_india_in_person";
  return null;
}

/**
 * Is there enough evidence this is a genuine competition from a real organizer?
 * Returns the reasons we trust it, or null if the evidence is too thin (listing is left out).
 */
export function trustReasons(c: Candidate): string[] | null {
  const org = classifyOrganizer(c.organizer);
  const reasons: string[] = [];
  const kindWord = { company: "company", college: "college / university", government: "government body", platform: "platform", community: "organizer" }[org.kind];
  if (org.recognised) reasons.push(`Run by a recognised ${kindWord}`);
  if (c.signals.sourceManaged) reasons.push(`Run by ${c.source === "devpost" ? "Devpost" : "HackerEarth"} itself`);
  if (c.signals.sourceVerified && c.source === "devfolio") reasons.push("Verified by Devfolio");
  if (c.signals.sourceVerified && c.source === "devpost") reasons.push("Featured by Devpost");
  const regs = c.registrations ?? 0;
  if (regs >= 100) reasons.push(`${regs.toLocaleString("en-IN")} people registered`);

  let strong = org.recognised || Boolean(c.signals.sourceManaged) || Boolean(c.signals.sourceVerified);
  if (!strong) strong = crowdEvidence(c, regs);
  // HackerEarth's feed is hand-picked by HackerEarth, so the listing itself is the evidence.
  if (!strong && c.source === "hackerearth") {
    reasons.push("Hand-picked by HackerEarth");
    strong = true;
  }
  if (!strong) return null;

  reasons.push("Registration link is on the official site");
  return reasons;
}

/**
 * For organizers we don't recognise, the crowd has to vouch for them. Paid entry from an unknown
 * organizer is never enough (a common pattern for paid "challenges" that are really course funnels).
 */
function crowdEvidence(c: Candidate, regs: number): boolean {
  if (c.fee.paid) return false;
  if (c.source === "devpost") return regs >= 200;
  const cash = c.prize.currency === "USD" ? (c.prize.amount ?? 0) * 85 : (c.prize.amount ?? 0);
  return (regs >= 250 && cash >= 10000) || regs >= 1000;
}
