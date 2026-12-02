import { TYPE_LABEL, type Competition } from "../lib/competition.ts";
import type { Candidate } from "./types.ts";

// Summaries are assembled from structured fields, so nothing is copied from the source's text.

export function writeSummary(c: Candidate, field: Competition["field"]): string {
  const kind = TYPE_LABEL[c.type].toLowerCase();
  const article = /^[aeiou]/.test(kind) ? "An" : "A";
  const focus = c.tags.filter((t) => t && t.length < 40).slice(0, 2);
  const parts: string[] = [];

  parts.push(`${article} ${kind} by ${c.organizer}${focus.length ? `, focused on ${joinWords(focus.map((f) => f.toLowerCase()))}` : ""}.`);

  const team = c.team.max <= 1 ? "Solo entry" : c.team.min === c.team.max ? `Teams of ${c.team.max}` : `Teams of ${c.team.min}–${c.team.max}`;
  const where = c.mode === "online" ? "online" : c.mode === "hybrid" ? `hybrid${c.city ? `, ${c.city}` : ""}` : `in person${c.city ? ` in ${c.city}` : ""}`;
  parts.push(`${team}, ${where}.`);

  if (c.eligibility.students && c.eligibility.working) parts.push("Students and working professionals can enter.");
  else if (c.eligibility.working) parts.push("Working professionals can enter.");
  else if (c.eligibility.students) parts.push("For students.");

  if (field === "other") parts.push("Outside business, product and data, but a good build-and-ship opportunity.");
  return parts.join(" ");
}

function joinWords(w: string[]): string {
  return w.length <= 1 ? (w[0] ?? "") : `${w.slice(0, -1).join(", ")} and ${w[w.length - 1]}`;
}
