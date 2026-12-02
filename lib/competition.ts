// Shared shape of a published listing. Used by the collector (pipeline/) and the site (app/).
// Keep this file free of runtime imports so Node can run it directly with type stripping.

export type SourceId = "unstop" | "devfolio" | "devpost" | "hackerearth";

export type CompetitionType =
  | "case"
  | "hackathon"
  | "data"
  | "quiz"
  | "innovation"
  | "bschool"
  | "other";

/** Which field the listing belongs to. business/product/data rank first ("Your field"). */
export type Field = "business" | "product" | "data" | "other";

export type Role = "ba" | "strategy" | "pa";

export type Mode = "online" | "offline" | "hybrid";

export type OrganizerKind = "company" | "college" | "government" | "platform" | "community";

export interface Competition {
  /** Stable id: `${source}:${sourceId}` */
  id: string;
  title: string;
  organizer: string;
  organizerKind: OrganizerKind;
  type: CompetitionType;
  field: Field;
  roles: Role[];
  eligibility: {
    students: boolean;
    working: boolean;
    /** Short human text, e.g. "Students · Freshers · Working professionals" */
    label: string;
  };
  mode: Mode;
  city?: string;
  state?: string;
  team: { min: number; max: number };
  prize: {
    /** Total cash pool in the stated currency, when known. */
    amount?: number;
    currency?: "INR" | "USD";
    /** Fallback text when no amount ("Certificates, internships"). */
    text?: string;
  };
  fee: { paid: boolean; note?: string };
  /** ISO time registration/submission closes. Always conservative (never later than the real one). */
  deadline: string;
  /** True when the source only gives a date, not a time; we then use the start of that day (UTC). */
  deadlineApprox?: boolean;
  /** ISO end of the event, when known. */
  eventEnd?: string;
  /** Where the user registers. Always on the organizer's or platform's official domain. */
  officialUrl: string;
  source: SourceId;
  /** Number of people registered on the source, when shown. */
  registrations?: number;
  /** Written by us from structured fields; never copied text. */
  summary: string;
  tags: string[];
  /** Why we consider this genuine (shown on hover in the detail panel). */
  trust: string[];
  firstSeenAt: string;
  lastCheckedAt: string;
}

export interface CompetitionsFile {
  generatedAt: string;
  sources: { id: SourceId; label: string; fetched: number; published: number; ok: boolean }[];
  competitions: Competition[];
}

export interface PipelineReport {
  generatedAt: string;
  fetched: number;
  published: number;
  rejected: { id: string; title: string; reason: string }[];
  rejectedByReason: Record<string, number>;
  sourceErrors: { source: SourceId; error: string }[];
}

export const SOURCE_LABEL: Record<SourceId, string> = {
  unstop: "Unstop",
  devfolio: "Devfolio",
  devpost: "Devpost",
  hackerearth: "HackerEarth",
};

export const TYPE_LABEL: Record<CompetitionType, string> = {
  case: "Case competition",
  hackathon: "Hackathon",
  data: "Data challenge",
  quiz: "Quiz",
  innovation: "Ideathon / B-plan",
  bschool: "B-school contest",
  other: "Competition",
};

export const FIELD_LABEL: Record<Field, string> = {
  business: "Business",
  product: "Product",
  data: "Data",
  other: "General",
};

export const ROLE_LABEL: Record<Role, string> = {
  ba: "Business Analyst",
  strategy: "Strategy",
  pa: "Product Analyst",
};
