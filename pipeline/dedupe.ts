import type { Competition } from "../lib/competition.ts";

// The same event is often listed on two platforms (e.g. Unstop and Devfolio).
// Same normalised title + deadlines within 3 days = duplicate. Keep the one with more registrations.

const THREE_DAYS = 3 * 24 * 60 * 60 * 1000;

export function normaliseTitle(t: string): string {
  return t
    .toLowerCase()
    .replace(/\b20\d\d\b/g, "")
    .replace(/\b(the|season|edition|s\d+|v\d+(\.\d+)?)\b/g, "")
    .replace(/[^a-z0-9]+/g, "");
}

export function dedupe(items: Competition[]): { kept: Competition[]; dropped: Competition[] } {
  const byKey = new Map<string, Competition[]>();
  for (const c of items) {
    const k = normaliseTitle(c.title);
    byKey.set(k, [...(byKey.get(k) ?? []), c]);
  }
  const kept: Competition[] = [];
  const dropped: Competition[] = [];
  for (const group of byKey.values()) {
    const remaining = [...group].sort((a, b) => (b.registrations ?? 0) - (a.registrations ?? 0));
    while (remaining.length) {
      const best = remaining.shift()!;
      kept.push(best);
      for (let i = remaining.length - 1; i >= 0; i--) {
        const other = remaining[i];
        const sameOrganizerOrSource = other.source !== best.source || normaliseTitle(other.organizer) === normaliseTitle(best.organizer);
        if (sameOrganizerOrSource && Math.abs(Date.parse(other.deadline) - Date.parse(best.deadline)) <= THREE_DAYS) {
          dropped.push(other);
          remaining.splice(i, 1);
        }
      }
    }
  }
  return { kept, dropped };
}
