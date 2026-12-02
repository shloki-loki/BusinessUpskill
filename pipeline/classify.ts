import type { Field, Role } from "../lib/competition.ts";
import type { Candidate } from "./types.ts";

// Field match decides ranking: business / product / data listings appear first as "Your field".
// Structured signals (work functions, themes, subtype) weigh 2; words in the title weigh 1.

const FIELD_WORDS: Record<Exclude<Field, "other">, RegExp> = {
  business:
    /\b(case[ _]competition|case study|strategy|consult\w*|business analysis|business development|marketing|brand\w*|finance|financial|investment\w*|valuation|m&a|merger\w*|acquisition\w*|policy|public policy|operations|supply chain|sustainability analysis|founder.?s office|entrepreneur\w*|b-?plan|business plan|business|pitch\w*|startup|sales|human resources|\bhr\b|stock|trading|econom\w*|banking|go-to-market|gtm|pricing|manager)\b/i,
  product:
    /\b(product management|product manager|product strategy|product sense|product case|product teardown|product thinking|product analytics|product challenge|product launch|\bpm\b|ideathon|innovation[ _]challenge|user research|ux research|design thinking|customer discovery)\b/i,
  data: /\b(data analysis|data analytics|data science|data interpretation|data visuali[sz]ation|business analytics|analytics|sql|power ?bi|tableau|excel|dashboard\w*|datathon|statistics|data(?! ?structures?| ?bases?))\b/i,
};

// Signals that a listing is about something else entirely (creative, sport, pure engineering).
// Who organizes it doesn't change what it is: a reel contest at an IIM is still a reel contest.
const OFF_FIELD =
  /\b(creative direction|video editing|video|reel\w*|short film|film\w*|photograph\w*|graphic design|content writing|editorial|poetry|essay|debate|games? & sports|sports|online gaming|esports|music|dance|art|robotics|electronics|embedded|mechanical|cyber security|ethical hacking|ctf|software development|full stack|web development|app development|data structures|algorithms|competitive programming|coding|network\w*|it operations|devops|cloud computing|blockchain|web3|game development)\b/i;

export function classifyField(c: Candidate): Field {
  const structured = c.signals.keywords.join(" | ");
  const title = c.title;
  const score: Record<Exclude<Field, "other">, number> = { business: 0, product: 0, data: 0 };
  for (const f of Object.keys(score) as Exclude<Field, "other">[]) {
    score[f] += countMatches(FIELD_WORDS[f], structured) * 2 + countMatches(FIELD_WORDS[f], title);
  }
  if (c.type === "case") score.business += 3;
  if (c.type === "data") score.data += 3;
  if (c.type === "innovation") score.product += 2;
  const best = (["business", "product", "data"] as const).reduce((a, b) => (score[b] > score[a] ? b : a));
  const offField = countMatches(OFF_FIELD, structured) * 2 + countMatches(OFF_FIELD, title);
  if (offField >= score[best]) return "other";
  return score[best] > 0 ? best : "other";
}

export function rolesFor(c: Candidate, field: Field): Role[] {
  const text = `${c.title} ${c.signals.keywords.join(" ")}`;
  const roles = new Set<Role>();
  if (field === "business") {
    if (/strategy|consult|case|finance|valuation|m&a|merger|policy|investment|pitch|b-?plan|entrepreneur/i.test(text) || c.type === "case") roles.add("strategy");
    if (/business analysis|operations|supply chain|marketing|sales|business development|analytics|data/i.test(text)) roles.add("ba");
    if (roles.size === 0) roles.add("strategy").add("ba");
  }
  if (field === "product") {
    roles.add("pa");
    if (/innovation|ideathon|b-?plan|pitch|startup/i.test(text)) roles.add("strategy");
  }
  if (field === "data") roles.add("pa").add("ba");
  return [...roles];
}

function countMatches(re: RegExp, text: string): number {
  return (text.match(new RegExp(re.source, "gi")) ?? []).length;
}
