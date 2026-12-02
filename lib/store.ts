"use client";

// Everything a user does is saved in their own browser (localStorage). No account, no server.
// The state is versioned so future updates can migrate old data instead of breaking it.
import { useSyncExternalStore } from "react";
import type { Competition, Role } from "./competition";

export type SavedStatus = "interested" | "registered" | "submitted" | "result";

export const STATUS_ORDER: SavedStatus[] = ["interested", "registered", "submitted", "result"];
export const STATUS_LABEL: Record<SavedStatus, string> = {
  interested: "Interested",
  registered: "Registered",
  submitted: "Submitted",
  result: "Result",
};

export interface Proof {
  url: string;
  issuer: string;
  kind: "certificate" | "submission";
  verifiedAt: string;
}

export interface SavedItem {
  id: string;
  /** Snapshot so the desk still works after the listing expires and leaves the feed. */
  title: string;
  organizer: string;
  deadline: string;
  officialUrl: string;
  source: Competition["source"];
  type: Competition["type"];
  savedAt: string;
  status: SavedStatus;
  statusAt: string;
  proof?: Proof;
  resultNote?: string;
}

/** A proven activity. Only these turn a day green on the heatmap. */
export interface ActivityEvent {
  id: string;
  at: string;
  kind: "competition_proof";
  label: string;
  proof: "certificate" | "submission";
  ref: string;
}

export interface AppState {
  version: 1;
  profile: { roles: Role[]; status: "student" | "working" | null; onboardedAt?: string };
  saved: Record<string, SavedItem>;
  activity: ActivityEvent[];
  ui: { backupDismissedAt?: string; lastBackupAt?: string };
}

const KEY = "bu:state";
const CURRENT_VERSION = 1;

export const DEFAULT_STATE: AppState = {
  version: 1,
  profile: { roles: [], status: null },
  saved: {},
  activity: [],
  ui: {},
};

let cache: AppState | null = null;
let cacheRaw: string | null = null;
const listeners = new Set<() => void>();

function read(): AppState {
  if (typeof window === "undefined") return DEFAULT_STATE;
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(KEY);
  } catch {
    return cache ?? DEFAULT_STATE;
  }
  if (raw === cacheRaw && cache) return cache;
  cacheRaw = raw;
  cache = raw ? migrate(safeParse(raw)) : DEFAULT_STATE;
  return cache;
}

function safeParse(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/** Bring any older saved shape up to the current version. Unknown data falls back to defaults. */
export function migrate(input: unknown): AppState {
  if (!input || typeof input !== "object") return DEFAULT_STATE;
  const s = input as Partial<AppState>;
  if (s.version !== CURRENT_VERSION) {
    // Only version 1 exists so far. Future migrations go here, one step at a time.
    return DEFAULT_STATE;
  }
  return {
    version: 1,
    profile: { ...DEFAULT_STATE.profile, ...(s.profile ?? {}) },
    saved: s.saved && typeof s.saved === "object" ? s.saved : {},
    activity: Array.isArray(s.activity) ? s.activity : [],
    ui: s.ui && typeof s.ui === "object" ? s.ui : {},
  };
}

export function setState(update: (s: AppState) => AppState) {
  const next = update(read());
  const raw = JSON.stringify(next);
  cache = next;
  cacheRaw = raw;
  try {
    window.localStorage.setItem(KEY, raw);
  } catch {
    // Storage full or blocked (private mode): keep working in memory for this visit.
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function useAppState(): AppState {
  return useSyncExternalStore(subscribe, read, () => DEFAULT_STATE);
}

/** False during the server render and the first client paint, true once browser data is readable. */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}

// ---------- actions ----------

export function saveCompetition(c: Competition, status: SavedStatus = "interested") {
  const now = new Date().toISOString();
  setState((s) => {
    const prev = s.saved[c.id];
    const item: SavedItem = {
      id: c.id,
      title: c.title,
      organizer: c.organizer,
      deadline: c.deadline,
      officialUrl: c.officialUrl,
      source: c.source,
      type: c.type,
      savedAt: prev?.savedAt ?? now,
      status,
      statusAt: now,
      proof: prev?.proof,
      resultNote: prev?.resultNote,
    };
    return { ...s, saved: { ...s.saved, [c.id]: item } };
  });
}

export function setStatus(id: string, status: SavedStatus) {
  setState((s) => (s.saved[id] ? { ...s, saved: { ...s.saved, [id]: { ...s.saved[id], status, statusAt: new Date().toISOString() } } } : s));
}

export function removeSaved(id: string) {
  setState((s) => {
    const saved = { ...s.saved };
    delete saved[id];
    // Proven activity stays on the heatmap even if the listing is removed from the desk.
    return { ...s, saved };
  });
}

export function recordProof(id: string, proof: Proof) {
  setState((s) => {
    const item = s.saved[id];
    if (!item) return s;
    const event: ActivityEvent = {
      id: `${id}:${proof.kind}`,
      at: proof.verifiedAt,
      kind: "competition_proof",
      label: `${proof.kind === "certificate" ? "Certificate" : "Submission"} verified: ${item.title}`,
      proof: proof.kind,
      ref: id,
    };
    const activity = [...s.activity.filter((a) => a.id !== event.id), event];
    const status: SavedStatus = item.status === "interested" || item.status === "registered" ? "submitted" : item.status;
    return { ...s, activity, saved: { ...s.saved, [id]: { ...item, proof, status, statusAt: new Date().toISOString() } } };
  });
}

export function setProfile(profile: AppState["profile"]) {
  setState((s) => ({ ...s, profile }));
}

export function setUi(ui: Partial<AppState["ui"]>) {
  setState((s) => ({ ...s, ui: { ...s.ui, ...ui } }));
}

// ---------- backup ----------

export function exportBackup(): string {
  const state = read();
  setUi({ lastBackupAt: new Date().toISOString() });
  return JSON.stringify({ app: "business-upskill", exportedAt: new Date().toISOString(), state }, null, 2);
}

export function importBackup(text: string): { ok: true } | { ok: false; error: string } {
  const parsed = safeParse(text) as { app?: string; state?: unknown } | null;
  if (!parsed || parsed.app !== "business-upskill" || !parsed.state) {
    return { ok: false, error: "This file isn't a backup from this site." };
  }
  const state = migrate(parsed.state);
  if (state === DEFAULT_STATE) return { ok: false, error: "This backup is from a version we can't read." };
  setState(() => state);
  return { ok: true };
}

export function resetAll() {
  setState(() => DEFAULT_STATE);
}
