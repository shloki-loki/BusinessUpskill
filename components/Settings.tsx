"use client";

import { useRef, useState } from "react";
import { ROLE_LABEL, type Role } from "@/lib/competition";
import { relativeTime } from "@/lib/format";
import { downloadFile } from "@/lib/ics";
import { exportBackup, importBackup, resetAll, setProfile, useAppState, useHydrated } from "@/lib/store";
import { useNow } from "@/lib/useNow";

export default function Settings() {
  const state = useAppState();
  const hydrated = useHydrated();
  const now = useNow();
  const fileRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  if (!hydrated) return null;
  const { profile } = state;
  const toggleRole = (r: Role) =>
    setProfile({ ...profile, roles: profile.roles.includes(r) ? profile.roles.filter((x) => x !== r) : [...profile.roles, r] });

  return (
    <div>
      <section className="settings-block">
        <h2>Your roles</h2>
        <p>These decide what counts as &ldquo;your field&rdquo; across the site.</p>
        <div className="seg">
          {(Object.keys(ROLE_LABEL) as Role[]).map((r) => (
            <button key={r} className="seg__opt" aria-pressed={profile.roles.includes(r)} onClick={() => toggleRole(r)}>
              {ROLE_LABEL[r]}
            </button>
          ))}
        </div>
        <div className="seg" style={{ marginTop: 10 }}>
          {(
            [
              ["student", "Student"],
              ["working", "Working"],
            ] as const
          ).map(([v, l]) => (
            <button key={v} className="seg__opt" aria-pressed={profile.status === v} onClick={() => setProfile({ ...profile, status: v })}>
              {l}
            </button>
          ))}
        </div>
      </section>

      <section className="settings-block">
        <h2>Back up your progress</h2>
        <p>
          Downloads a small file with your desk, statuses and verified proof. Last backup:{" "}
          {state.ui.lastBackupAt && now ? relativeTime(state.ui.lastBackupAt, now) : "never"}.
        </p>
        <div className="actions">
          <button
            className="btn"
            onClick={() => {
              downloadFile(`business-upskill-backup-${new Date().toISOString().slice(0, 10)}.json`, exportBackup(), "application/json");
              setMessage({ ok: true, text: "Backup downloaded." });
            }}
          >
            Download backup
          </button>
          <button className="btn btn--ghost" onClick={() => fileRef.current?.click()}>
            Restore from a backup
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              const res = importBackup(await f.text());
              setMessage(res.ok ? { ok: true, text: "Restored. Your desk is back." } : { ok: false, text: res.error });
              e.target.value = "";
            }}
          />
        </div>
        {message && (
          <p className={message.ok ? "okline" : "errline"} style={{ marginTop: 12 }}>
            {message.text}
          </p>
        )}
      </section>

      <section className="settings-block">
        <h2>Start over</h2>
        <p>Clears your desk, proof and preferences from this browser. Download a backup first if you might want them back.</p>
        <button
          className="btn btn--ghost"
          onClick={() => {
            if (window.confirm("Clear everything saved in this browser? This can't be undone without a backup.")) {
              resetAll();
              try {
                localStorage.removeItem("bu:filters");
              } catch {
                /* ignore */
              }
              setMessage({ ok: true, text: "Cleared." });
            }
          }}
        >
          Clear everything
        </button>
      </section>
    </div>
  );
}
