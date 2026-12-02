import type { Competition, CompetitionType, Field, Role } from "./competition";
import { prizeValue } from "./format";

export interface Filters {
  q: string;
  fields: Field[];
  types: CompetitionType[];
  join: "any" | "working" | "students";
  mode: "any" | "online" | "inperson";
  city: string;
  freeOnly: boolean;
  within: "any" | "48h" | "week" | "month";
  sort: "deadline" | "prize" | "new" | "popular";
}

export const DEFAULT_FILTERS: Filters = {
  q: "",
  fields: [],
  types: [],
  join: "any",
  mode: "any",
  city: "",
  freeOnly: true,
  within: "any",
  sort: "deadline",
};

const WITHIN_MS = { "48h": 48 * 3600e3, week: 7 * 86400e3, month: 31 * 86400e3 } as const;

export function isOpen(c: Competition, now: number): boolean {
  return Date.parse(c.deadline) > now;
}

export function matches(c: Competition, f: Filters, now: number): boolean {
  if (!isOpen(c, now)) return false;
  if (f.freeOnly && c.fee.paid) return false;
  if (f.fields.length && !f.fields.includes(c.field)) return false;
  if (f.types.length && !f.types.includes(c.type)) return false;
  if (f.join === "working" && !c.eligibility.working) return false;
  if (f.join === "students" && !c.eligibility.students) return false;
  if (f.mode === "online" && c.mode !== "online" && c.mode !== "hybrid") return false;
  if (f.mode === "inperson" && c.mode === "online") return false;
  if (f.mode === "inperson" && f.city && c.city !== f.city) return false;
  if (f.within !== "any" && Date.parse(c.deadline) - now > WITHIN_MS[f.within]) return false;
  if (f.q) {
    const hay = `${c.title} ${c.organizer} ${c.tags.join(" ")} ${c.city ?? ""}`.toLowerCase();
    if (!f.q.toLowerCase().split(/\s+/).filter(Boolean).every((w) => hay.includes(w))) return false;
  }
  return true;
}

export function sortList(list: Competition[], sort: Filters["sort"]): Competition[] {
  const out = [...list];
  if (sort === "deadline") out.sort((a, b) => Date.parse(a.deadline) - Date.parse(b.deadline));
  if (sort === "prize") out.sort((a, b) => prizeValue(b.prize) - prizeValue(a.prize));
  if (sort === "new") out.sort((a, b) => Date.parse(b.firstSeenAt) - Date.parse(a.firstSeenAt));
  if (sort === "popular") out.sort((a, b) => (b.registrations ?? 0) - (a.registrations ?? 0));
  return out;
}

/** "Your field" = business/product/data, narrowed to the user's roles when they picked any. */
export function inYourField(c: Competition, roles: Role[]): boolean {
  if (c.field === "other") return false;
  if (!roles.length) return true;
  return c.roles.some((r) => roles.includes(r));
}
