"use client";

import Link from "next/link";
import { useState } from "react";
import type { Competition } from "@/lib/competition";
import { shortDate, timeLeft } from "@/lib/format";
import { STATUS_LABEL, STATUS_ORDER, useAppState, useHydrated, type SavedStatus } from "@/lib/store";
import { useNow } from "@/lib/useNow";
import CompetitionDrawer from "./CompetitionDrawer";
import Heatmap from "./Heatmap";
import { IconCheck } from "./Icons";

const HINT: Record<SavedStatus, string> = {
  interested: "Shortlisted. Register before the deadline.",
  registered: "You're in. Submit your entry.",
  submitted: "Entry in. Add your certificate when it arrives.",
  result: "Done. Note how it went.",
};

export default function Desk({ competitions }: { competitions: Competition[] }) {
  const state = useAppState();
  const hydrated = useHydrated();
  const now = useNow();
  const [openId, setOpenId] = useState<string | null>(null);
  const items = Object.values(state.saved).sort((a, b) => Date.parse(a.deadline) - Date.parse(b.deadline));
  const byId = new Map(competitions.map((c) => [c.id, c]));
  const opened = openId ? state.saved[openId] : undefined;

  if (!hydrated) return <p className="empty">Opening your desk…</p>;

  return (
    <div className="wrap">
      <h3 className="box-title" style={{ marginTop: 0 }}>
        Proven activity
        <span className="note">{state.activity.length} verified</span>
      </h3>
      {now && <Heatmap events={state.activity} now={now} weeks={26} />}

      <h3 className="box-title">Your pipeline</h3>
      {items.length === 0 ? (
        <div className="notice" style={{ borderTop: 0, paddingTop: 0 }}>
          <p className="notice__lede">
            Your desk is empty. Open any competition and choose Interested or Registered to track it here, with its deadline, your
            status and, once you finish, your verified certificate.
          </p>
          <p style={{ marginTop: 16 }}>
            <Link className="btn" href="/competitions">
              Browse competitions
            </Link>
          </p>
        </div>
      ) : (
        <div className="desk">
          {STATUS_ORDER.map((status) => {
            const col = items.filter((i) => i.status === status);
            return (
              <div key={status} className="desk__col">
                <h3>
                  {STATUS_LABEL[status]} <span>{col.length}</span>
                </h3>
                <p className="desk__hint">{HINT[status]}</p>
                {col.map((i) => {
                  const left = now ? timeLeft(i.deadline, now) : null;
                  return (
                    <button
                      key={i.id}
                      className={`desk-card${left?.closed && status === "interested" ? " desk-card--expired" : ""}`}
                      onClick={() => setOpenId(i.id)}
                    >
                      <div className="desk-card__title">{i.title}</div>
                      <div className="desk-card__meta">
                        <span>{i.organizer}</span>
                      </div>
                      <div className="desk-card__meta">
                        <span className={left?.urgent ? "mono" : "mono muted"} style={left?.urgent ? { color: "var(--accent)" } : undefined}>
                          {left ? (left.closed ? `Closed ${shortDate(i.deadline)}` : `${left.text} left`) : shortDate(i.deadline)}
                        </span>
                        {i.proof && (
                          <span className="tag tag--ok">
                            <IconCheck size={10} /> Proven
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
      )}

      {opened && <CompetitionDrawer competition={byId.get(opened.id)} savedOnly={opened} onClose={() => setOpenId(null)} />}
    </div>
  );
}
