"use client";

import Link from "next/link";
import { useState } from "react";
import { SOURCE_LABEL, TYPE_LABEL, type Competition, type CompetitionsFile } from "@/lib/competition";
import { inYourField, isOpen } from "@/lib/filter";
import { formatPrize, relativeTime, timeLeft } from "@/lib/format";
import { useAppState, useHydrated } from "@/lib/store";
import { useNow } from "@/lib/useNow";
import CompetitionDrawer from "./CompetitionDrawer";
import Heatmap from "./Heatmap";
import { IconArrowOut } from "./Icons";

export default function FrontPage({ file }: { file: CompetitionsFile }) {
  const state = useAppState();
  const hydrated = useHydrated();
  const now = useNow();
  const [openId, setOpenId] = useState<string | null>(null);
  const clock = now ?? Date.parse(file.generatedAt);
  const roles = state.profile.roles;
  const working = state.profile.status === "working";

  const open = file.competitions.filter((c) => isOpen(c, clock) && !c.fee.paid);
  const canJoin = (c: Competition) => !working || c.eligibility.working;
  const mine = open.filter((c) => inYourField(c, roles) && canJoin(c));
  const week = mine.filter((c) => Date.parse(c.deadline) - clock < 7 * 86400e3);

  // Lead: your nearest saved deadline, else the most popular listing in your field closing this week.
  const savedOpen = Object.values(state.saved)
    .filter((s) => Date.parse(s.deadline) > clock && s.status !== "result")
    .sort((a, b) => Date.parse(a.deadline) - Date.parse(b.deadline));
  const leadSaved = savedOpen[0] ? file.competitions.find((c) => c.id === savedOpen[0].id) : undefined;
  const leadPool = week.length ? week : mine;
  const lead = leadSaved ?? [...leadPool].sort((a, b) => (b.registrations ?? 0) - (a.registrations ?? 0))[0];
  // A quiet week falls back to the next deadlines in your field, so the column is never empty.
  const quietWeek = week.filter((c) => c.id !== lead?.id).length === 0;
  const briefs = (quietWeek ? mine : week).filter((c) => c.id !== lead?.id).slice(0, 7);
  const companyBriefs = mine
    .filter((c) => c.organizerKind === "company" && c.id !== lead?.id)
    .sort((a, b) => (b.prize.amount ?? 0) - (a.prize.amount ?? 0))
    .slice(0, 4);

  const savedCount = Object.keys(state.saved).length;
  const registered = Object.values(state.saved).filter((s) => s.status !== "interested").length;
  const proven = state.activity.length;
  const opened = openId ? file.competitions.find((c) => c.id === openId) : undefined;

  return (
    <div className="front">
      <div className="front__col">
        {lead && (
          <article className="lead">
            <div className="kicker kicker--accent">
              {leadSaved ? "Your next deadline" : "Lead story · in your field this week"}
            </div>
            <h2>
              <button onClick={() => setOpenId(lead.id)}>{lead.title}</button>
            </h2>
            <p className="drawer__standfirst">{lead.summary}</p>
            <div style={{ display: "flex", gap: 16, alignItems: "center", flexWrap: "wrap", marginTop: 14 }}>
              <span className="lead__countdown">{now ? `${timeLeft(lead.deadline, now).text} left` : " "}</span>
              {formatPrize(lead.prize) && <span className="mono">{formatPrize(lead.prize)} prize pool</span>}
              <span className="muted" style={{ fontSize: 13 }}>
                {lead.organizer}
              </span>
            </div>
            <div className="actions" style={{ marginTop: 16 }}>
              <button className="btn" onClick={() => setOpenId(lead.id)}>
                Read the brief
              </button>
              <a className="btn btn--ghost" href={lead.officialUrl} target="_blank" rel="noopener noreferrer">
                Register <IconArrowOut size={12} />
              </a>
            </div>
          </article>
        )}

        <h3 className="box-title">
          {quietWeek ? "Closing next" : "Closing this week"}
          {working ? " · open to professionals" : ""}
          <Link href="/competitions">All competitions →</Link>
        </h3>
        {briefs.length === 0 && <p className="empty">Nothing open in your field right now. See everything on the Competitions page.</p>}
        <ul className="brief-list">
          {briefs.map((c) => {
            const left = now ? timeLeft(c.deadline, now) : null;
            return (
              <li key={c.id}>
                <button className="brief" onClick={() => setOpenId(c.id)}>
                  <span className={`brief__time${left?.urgent ? " brief__time--urgent" : ""}`}>{left?.text ?? "·"}</span>
                  <span>
                    <span className="brief__title">{c.title}</span>
                    <span className="brief__org" style={{ display: "block" }}>
                      {TYPE_LABEL[c.type]} · {c.organizer}
                      {formatPrize(c.prize) ? ` · ${formatPrize(c.prize)}` : ""}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        {companyBriefs.length > 0 && (
          <>
            <h3 className="box-title">
              Real briefs from real companies
              <Link href="/live-work">Live work →</Link>
            </h3>
            <ul className="brief-list">
              {companyBriefs.map((c) => (
                <li key={c.id}>
                  <button className="brief" onClick={() => setOpenId(c.id)}>
                    <span className="brief__time">{formatPrize(c.prize) ?? "·"}</span>
                    <span>
                      <span className="brief__title">{c.title}</span>
                      <span className="brief__org" style={{ display: "block" }}>
                        {c.organizer}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      <div className="front__col">
        <h3 className="box-title" style={{ marginTop: 0 }}>
          Your record
          <Link href="/desk">Your desk →</Link>
        </h3>
        <div className="stat-row">
          <div className="stat">
            <div className="stat__num">{hydrated ? savedCount : "0"}</div>
            <div className="stat__label">On your desk</div>
          </div>
          <div className="stat">
            <div className="stat__num">{hydrated ? registered : "0"}</div>
            <div className="stat__label">Registered or further</div>
          </div>
          <div className="stat">
            <div className="stat__num" style={{ color: proven ? "var(--ok)" : undefined }}>
              {hydrated ? proven : "0"}
            </div>
            <div className="stat__label">Proven</div>
          </div>
        </div>
        {now && <Heatmap events={state.activity} now={now} weeks={18} />}
        <p className="note" style={{ marginTop: 10 }}>
          A day turns green only when you verify a certificate or a submitted project. Ticking a box never counts.
        </p>

        <h3 className="box-title">The index</h3>
        <dl className="facts" style={{ gridTemplateColumns: "1fr auto" }}>
          {file.sources
            .filter((s) => s.published > 0)
            .map((s) => (
              <div key={s.id} style={{ display: "contents" }}>
                <dt>{SOURCE_LABEL[s.id]}</dt>
                <dd className="mono" style={{ textAlign: "right" }}>
                  {s.published}
                </dd>
              </div>
            ))}
          <dt>In your field</dt>
          <dd className="mono" style={{ textAlign: "right" }}>
            {mine.length}
          </dd>
        </dl>
        <p className="note" style={{ marginTop: 8 }}>
          Checked {now ? relativeTime(file.generatedAt, now) : "recently"}. Every listing passes{" "}
          <a href="https://github.com/shloki-loki/BusinessUpskill/blob/main/pipeline/RULES.md" target="_blank" rel="noopener noreferrer">
            ten published rules
          </a>{" "}
          before it appears here.
        </p>

        <h3 className="box-title">In the next editions</h3>
        <ul className="plan-list" style={{ marginTop: 0, borderTop: 0 }}>
          <li>
            <span className="mono">C1</span>
            <span>
              <strong>Skill tracks:</strong> SQL, RCA, guesstimates, cases, logic, product sense, verified by solving.
            </span>
          </li>
          <li>
            <span className="mono">C2</span>
            <span>
              <strong>Daily:</strong> one SQL, one RCA, one guesstimate, every day.
            </span>
          </li>
          <li>
            <span className="mono">D2</span>
            <span>
              <strong>Pitch Lab:</strong> record your introduction, get feedback.
            </span>
          </li>
        </ul>
      </div>

      {opened && <CompetitionDrawer competition={opened} onClose={() => setOpenId(null)} />}
    </div>
  );
}
