"use client";

import { dayKey } from "@/lib/format";
import type { ActivityEvent } from "@/lib/store";

/** GitHub-style record of proven activity. Only verified events count; ticked boxes never do. */
export default function Heatmap({ events, now, weeks = 20 }: { events: ActivityEvent[]; now: number; weeks?: number }) {
  const counts = new Map<string, number>();
  for (const e of events) {
    const k = dayKey(new Date(e.at));
    counts.set(k, (counts.get(k) ?? 0) + 1);
  }
  const today = new Date(now);
  const todayKey = dayKey(today);
  // Columns are weeks (Mon–Sun), ending with the current week.
  const dow = (today.getDay() + 6) % 7;
  const start = new Date(now - (weeks * 7 - 1 - (6 - dow)) * 86400000);
  const cells: { key: string; count: number; future: boolean }[] = [];
  for (let i = 0; i < weeks * 7; i++) {
    const d = new Date(start.getTime() + i * 86400000);
    const key = dayKey(d);
    cells.push({ key, count: counts.get(key) ?? 0, future: d.getTime() > now && key !== todayKey });
  }
  const total = events.length;

  return (
    <div>
      <div className="heatmap" role="img" aria-label={`${total} proven activities in the last ${weeks} weeks`}>
        {cells.map((c) => (
          <span
            key={c.key}
            className={`heatmap__cell${c.key === todayKey ? " heatmap__cell--today" : ""}`}
            data-level={c.future ? undefined : Math.min(4, c.count)}
            style={c.future ? { opacity: 0.35 } : undefined}
            title={`${c.key}: ${c.count} proven`}
          />
        ))}
      </div>
      <div className="heatmap-legend">
        <span>{total === 0 ? "Nothing proven yet: verify a certificate to light up your first day." : `${total} proven`}</span>
        <span className="heatmap-legend__scale">
          Less
          {[0, 1, 2, 3, 4].map((l) => (
            <span key={l} className="heatmap__cell" data-level={l || undefined} />
          ))}
          More
        </span>
      </div>
    </div>
  );
}
