"use client";

import { useEffect, useRef, useState } from "react";
import { FIELD_LABEL, ROLE_LABEL, SOURCE_LABEL, TYPE_LABEL, type Competition } from "@/lib/competition";
import { formatDeadline, formatPrize, modeText, relativeTime, teamText, timeLeft } from "@/lib/format";
import { buildIcs, downloadFile } from "@/lib/ics";
import {
  STATUS_LABEL,
  STATUS_ORDER,
  recordProof,
  removeSaved,
  saveCompetition,
  setStatus,
  useAppState,
  type SavedItem,
} from "@/lib/store";
import { useNow } from "@/lib/useNow";
import { IconArrowOut, IconCalendar, IconCheck, IconClose } from "./Icons";

const REPO_ISSUES = "https://github.com/shloki-loki/BusinessUpskill/issues/new";

/** Detail panel. Works from a live listing, or from the saved snapshot once the listing has left the feed. */
export default function CompetitionDrawer({
  competition,
  savedOnly,
  onClose,
}: {
  competition?: Competition;
  savedOnly?: SavedItem;
  onClose: () => void;
}) {
  const state = useAppState();
  const now = useNow();
  const closeRef = useRef<HTMLButtonElement>(null);
  const id = competition?.id ?? savedOnly!.id;
  const saved = state.saved[id];
  const c = competition;
  const title = c?.title ?? savedOnly!.title;
  const deadline = c?.deadline ?? savedOnly!.deadline;
  const officialUrl = c?.officialUrl ?? savedOnly!.officialUrl;
  const left = now ? timeLeft(deadline, now) : null;

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  const reportUrl = `${REPO_ISSUES}?${new URLSearchParams({
    title: `Listing problem: ${title}`,
    body: `Listing: ${title}\nID: ${id}\nLink: ${officialUrl}\n\nWhat's wrong (expired, fake, wrong details, paid but marked free…):\n`,
    labels: "listing-report",
  })}`;

  return (
    <>
      <div className="scrim" onClick={onClose} />
      <aside className="drawer" role="dialog" aria-modal="true" aria-labelledby="drawer-title">
        <div className="drawer__bar">
          <span className="kicker">
            {c ? `${SOURCE_LABEL[c.source]} · ${TYPE_LABEL[c.type]}` : `${SOURCE_LABEL[savedOnly!.source]} · saved`}
          </span>
          <button ref={closeRef} className="icon-btn btn--ghost btn btn--small" onClick={onClose} aria-label="Close">
            <IconClose />
          </button>
        </div>

        <div className="drawer__body">
          <div>
            {c && c.field !== "other" && <span className="tag tag--field">{FIELD_LABEL[c.field]}</span>}{" "}
            {c?.fee.paid && <span className="tag tag--fee">Entry fee</span>}
            <h2 id="drawer-title">{title}</h2>
            <div className="listing__org" style={{ fontSize: 15 }}>
              {c?.organizer ?? savedOnly!.organizer}
            </div>
          </div>

          {c && <p className="drawer__standfirst">{c.summary}</p>}

          <div className="boxed" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <div>
              <div className="kicker">{left?.closed ? "Registration closed" : "Registration closes"}</div>
              <div style={{ marginTop: 4, fontSize: 14 }}>
                {formatDeadline(deadline, c?.deadlineApprox)}
                {c?.deadlineApprox && <span className="muted"> (date only on source)</span>}
              </div>
            </div>
            {left && !left.closed && (
              <div className="mono" style={{ fontSize: 26, color: left.urgent ? "var(--accent)" : "var(--ink)" }}>
                {left.text}
              </div>
            )}
          </div>

          <div className="actions">
            <a className="btn" href={officialUrl} target="_blank" rel="noopener noreferrer">
              Register on official site <IconArrowOut size={13} />
            </a>
            {c && (
              <button className="btn btn--ghost" onClick={() => downloadFile(`${c.title.slice(0, 40)}.ics`, buildIcs(c), "text/calendar")}>
                <IconCalendar size={14} /> Add to calendar
              </button>
            )}
          </div>

          <section>
            <div className="kicker" style={{ marginBottom: 8 }}>
              {saved ? "On your desk" : "Track it on your desk"}
            </div>
            <div className="status-steps" role="group" aria-label="Your status">
              {STATUS_ORDER.map((s) => (
                <button
                  key={s}
                  aria-pressed={saved?.status === s}
                  onClick={() => (saved ? setStatus(id, s) : c && saveCompetition(c, s))}
                >
                  {STATUS_LABEL[s]}
                </button>
              ))}
            </div>
            {saved && (
              <div style={{ marginTop: 8, display: "flex", justifyContent: "space-between" }}>
                <span className="note">Saved in this browser.</span>
                <button className="linkish note" onClick={() => removeSaved(id)}>
                  Remove from desk
                </button>
              </div>
            )}
          </section>

          {saved && <ProofBox saved={saved} />}

          {c && (
            <dl className="facts">
              <dt>Format</dt>
              <dd>{TYPE_LABEL[c.type]}</dd>
              <dt>Where</dt>
              <dd>{modeText(c)}</dd>
              <dt>Team</dt>
              <dd>{teamText(c.team)}</dd>
              <dt>Who can join</dt>
              <dd>{c.eligibility.label}</dd>
              <dt>Prize</dt>
              <dd>
                {formatPrize(c.prize) ? <span className="mono">{formatPrize(c.prize)}</span> : null}
                {formatPrize(c.prize) && c.prize.text ? " · " : ""}
                {c.prize.text ?? (formatPrize(c.prize) ? "" : "See official page")}
              </dd>
              <dt>Entry</dt>
              <dd>{c.fee.paid ? <span style={{ color: "var(--accent)" }}>{c.fee.note ?? "Entry fee"}</span> : "Free"}</dd>
              {c.roles.length > 0 && (
                <>
                  <dt>Good for</dt>
                  <dd>{c.roles.map((r) => ROLE_LABEL[r]).join(", ")}</dd>
                </>
              )}
              {c.registrations ? (
                <>
                  <dt>Registered</dt>
                  <dd className="mono">{c.registrations.toLocaleString("en-IN")}</dd>
                </>
              ) : null}
              {c.tags.length > 0 && (
                <>
                  <dt>Topics</dt>
                  <dd>{c.tags.join(", ")}</dd>
                </>
              )}
            </dl>
          )}

          {c && (
            <section>
              <div className="kicker">Why it&rsquo;s listed</div>
              <ul className="trust-list">
                {c.trust.map((t) => (
                  <li key={t}>
                    <IconCheck size={13} />
                    <span>{t}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <p className="note">
            {c && now ? <>Confirmed open on {SOURCE_LABEL[c.source]} {relativeTime(c.lastCheckedAt || c.firstSeenAt, now)}. </> : null}
            Something wrong with this listing?{" "}
            <a href={reportUrl} target="_blank" rel="noopener noreferrer">
              Report it
            </a>
            .
          </p>
        </div>
      </aside>
    </>
  );
}

function ProofBox({ saved }: { saved: SavedItem }) {
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (saved.proof) {
    return (
      <section className="boxed" style={{ background: "var(--ok-soft)", borderColor: "transparent" }}>
        <div className="okline">
          <IconCheck /> {saved.proof.kind === "certificate" ? "Certificate verified" : "Submission verified"} on {saved.proof.issuer}
        </div>
        <p className="note" style={{ marginTop: 6 }}>
          This counts on your activity record.{" "}
          <a href={saved.proof.url} target="_blank" rel="noopener noreferrer">
            View proof
          </a>
        </p>
      </section>
    );
  }

  const verify = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/verify-proof", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url: url.trim() }),
      });
      const data = (await res.json()) as { ok: boolean; issuer?: string; kind?: "certificate" | "submission"; reason?: string };
      if (data.ok && data.issuer && data.kind) {
        recordProof(saved.id, { url: url.trim(), issuer: data.issuer, kind: data.kind, verifiedAt: new Date().toISOString() });
      } else {
        setError(data.reason ?? "We couldn't verify that link.");
      }
    } catch {
      setError("Couldn't reach the checker. Try again in a moment.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="boxed">
      <div className="kicker">Prove you took part</div>
      <p className="note" style={{ margin: "6px 0 10px" }}>
        Paste your participation or winner certificate link (Unstop, Kaggle, Forage, HackerEarth) or your submitted project page
        (Devpost, Devfolio). Ticking a box never turns your record green. A verified link does.
      </p>
      <div style={{ display: "flex", gap: 8 }}>
        <input
          className="input"
          type="url"
          placeholder="https://unstop.com/certificate-preview/…"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
        />
        <button className="btn" onClick={verify} disabled={busy || !/^https:\/\//.test(url.trim())}>
          {busy ? "Checking…" : "Verify"}
        </button>
      </div>
      {error && (
        <p className="errline" style={{ marginTop: 8 }}>
          {error}
        </p>
      )}
    </section>
  );
}
