"use client";

import { useState } from "react";
import { ROLE_LABEL, type Role } from "@/lib/competition";
import { setProfile } from "@/lib/store";
import { IconCheck } from "./Icons";

const ROLE_DESC: Record<Role, string> = {
  ba: "Requirements, metrics, operations, SQL and dashboards",
  strategy: "Consulting-style problem solving, cases, market sizing",
  pa: "Product metrics, experiments, user data, funnels",
};

export default function Onboarding() {
  const [roles, setRoles] = useState<Role[]>([]);
  const [status, setStatus] = useState<"student" | "working" | null>(null);

  const toggle = (r: Role) => setRoles((rs) => (rs.includes(r) ? rs.filter((x) => x !== r) : [...rs, r]));
  const finish = (skip = false) =>
    setProfile({ roles: skip ? [] : roles, status: skip ? null : status, onboardedAt: new Date().toISOString() });

  return (
    <>
      <div className="scrim" />
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="onb-title">
        <div className="modal__body">
          <div className="kicker kicker--accent">Welcome to the first edition</div>
          <h2 id="onb-title">Two questions, so the front page is about you.</h2>
          <p className="muted">Saved in this browser only. Change them any time in Settings.</p>

          <div style={{ marginTop: 20 }} className="kicker">
            Which roles are you working towards?
          </div>
          <div className="choice-grid">
            {(Object.keys(ROLE_LABEL) as Role[]).map((r) => (
              <button key={r} className="choice" aria-pressed={roles.includes(r)} onClick={() => toggle(r)}>
                <span className="choice__box">{roles.includes(r) && <IconCheck size={12} />}</span>
                <span>
                  <span className="choice__title">{ROLE_LABEL[r]}</span>
                  <br />
                  <span className="choice__desc">{ROLE_DESC[r]}</span>
                </span>
              </button>
            ))}
          </div>

          <div style={{ marginTop: 20 }} className="kicker">
            Where are you today?
          </div>
          <div className="choice-grid" style={{ gridTemplateColumns: "1fr 1fr" }}>
            {(
              [
                ["student", "Student", "College or recent graduate"],
                ["working", "Working", "Switching into these roles"],
              ] as const
            ).map(([v, t, d]) => (
              <button key={v} className="choice" aria-pressed={status === v} onClick={() => setStatus(v)}>
                <span className="choice__box">{status === v && <IconCheck size={12} />}</span>
                <span>
                  <span className="choice__title">{t}</span>
                  <br />
                  <span className="choice__desc">{d}</span>
                </span>
              </button>
            ))}
          </div>

          <div className="actions" style={{ marginTop: 22, justifyContent: "space-between", alignItems: "center" }}>
            <button className="linkish" onClick={() => finish(true)}>
              Skip for now
            </button>
            <button className="btn" onClick={() => finish()} disabled={!roles.length || !status}>
              Show me my edition
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
