import type { Competition, SourceId } from "../lib/competition.ts";

/** What a source adapter produces, before any checks. */
export interface Candidate
  extends Omit<Competition, "field" | "roles" | "summary" | "trust" | "firstSeenAt" | "lastCheckedAt"> {
  signals: Signals;
}

/** Raw facts the trust rules and classifier look at. Never shown to users directly. */
export interface Signals {
  source: SourceId;
  /** Words describing the listing: subtype, work functions, themes, skills. */
  keywords: string[];
  /** Source says it verified this listing/organizer. */
  sourceVerified?: boolean;
  /** Source manages the event itself (Devpost-managed, HackerEarth-run). */
  sourceManaged?: boolean;
  inviteOnly?: boolean;
  /** Only school students (class 6–12) may enter. */
  schoolOnly?: boolean;
  /** Only students of the organizing college may enter. */
  sameCollegeOnly?: boolean;
  country?: string;
  /** Raw listing kind on the source, e.g. "workshops", "events". */
  rawKind?: string;
}

export type RejectReason =
  | "missing_title"
  | "missing_organizer"
  | "bad_deadline"
  | "deadline_passed"
  | "url_not_official"
  | "invite_only"
  | "outside_india_in_person"
  | "school_only"
  | "own_college_only"
  | "not_a_competition"
  | "low_signal_organizer"
  | "duplicate"
  | "link_dead";

export interface Rejection {
  id: string;
  title: string;
  reason: RejectReason;
}

export interface SourceResult {
  source: SourceId;
  candidates: Candidate[];
  error?: string;
}
