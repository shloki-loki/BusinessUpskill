import type { Competition } from "./competition";

const IST = "Asia/Kolkata";

/** "₹1.6L", "₹25,000", "$120K". */
export function formatPrize(p: Competition["prize"]): string | null {
  if (!p.amount) return null;
  if (p.currency === "USD") {
    if (p.amount >= 1_000_000) return `$${trim(p.amount / 1_000_000)}M`;
    if (p.amount >= 1000) return `$${trim(p.amount / 1000)}K`;
    return `$${p.amount}`;
  }
  if (p.amount >= 1_00_00_000) return `₹${trim(p.amount / 1_00_00_000)}Cr`;
  if (p.amount >= 1_00_000) return `₹${trim(p.amount / 1_00_000)}L`;
  return `₹${p.amount.toLocaleString("en-IN")}`;
}

function trim(n: number): string {
  return n >= 10 ? Math.round(n).toString() : n.toFixed(1).replace(/\.0$/, "");
}

/** Prize amount in rupees, for sorting. */
export function prizeValue(p: Competition["prize"]): number {
  return (p.amount ?? 0) * (p.currency === "USD" ? 85 : 1);
}

/** Compact time left: "2d 4h", "5h 12m", "38m". */
export function timeLeft(deadline: string, now: number): { text: string; urgent: boolean; closed: boolean } {
  const ms = Date.parse(deadline) - now;
  if (ms <= 0) return { text: "Closed", urgent: false, closed: true };
  const mins = Math.floor(ms / 60000);
  const days = Math.floor(mins / 1440);
  const hours = Math.floor((mins % 1440) / 60);
  const m = mins % 60;
  const urgent = ms < 48 * 3600 * 1000;
  if (days >= 1) return { text: days >= 10 ? `${days}d` : `${days}d ${hours}h`, urgent, closed: false };
  if (hours >= 1) return { text: `${hours}h ${m}m`, urgent, closed: false };
  return { text: `${m}m`, urgent, closed: false };
}

export function formatDeadline(iso: string, approx?: boolean): string {
  const d = new Date(iso);
  const date = d.toLocaleDateString("en-IN", { timeZone: IST, day: "numeric", month: "short", year: "numeric" });
  if (approx) return date;
  const time = d.toLocaleTimeString("en-IN", { timeZone: IST, hour: "numeric", minute: "2-digit", hour12: true });
  return `${date}, ${time.replace(" ", " ").toLowerCase()} IST`;
}

export function shortDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-IN", { timeZone: IST, day: "numeric", month: "short" });
}

export function longToday(now: Date): string {
  return now.toLocaleDateString("en-GB", { timeZone: IST, weekday: "long", day: "numeric", month: "long", year: "numeric" });
}

export function relativeTime(iso: string, now: number): string {
  if (!iso) return "not yet";
  const s = Math.max(0, Math.round((now - Date.parse(iso)) / 1000));
  if (s < 90) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 36) return `${h}h ago`;
  return `${Math.round(h / 24)} days ago`;
}

export function teamText(t: Competition["team"]): string {
  if (t.max <= 1) return "Solo";
  return t.min === t.max ? `Teams of ${t.max}` : `Teams of ${t.min}–${t.max}`;
}

export function modeText(c: Pick<Competition, "mode" | "city">): string {
  if (c.mode === "online") return "Online";
  if (c.mode === "hybrid") return c.city ? `Hybrid · ${c.city}` : "Hybrid";
  return c.city ? `In person · ${c.city}` : "In person";
}

/** Day key in IST, e.g. "2026-12-02", used for the activity heatmap. */
export function dayKey(d: Date): string {
  return d.toLocaleDateString("en-CA", { timeZone: IST });
}
