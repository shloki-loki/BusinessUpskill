"use client";

import { useState } from "react";
import type { Competition } from "@/lib/competition";
import { isOpen } from "@/lib/filter";
import { useAppState } from "@/lib/store";
import { useNow } from "@/lib/useNow";
import CompetitionDrawer from "./CompetitionDrawer";
import { IconArrowOut } from "./Icons";
import Listing from "./Listing";

/** Live work: real problems set by real companies, plus data briefs you can publish analysis on. */
export default function LiveWork({ competitions, generatedAt }: { competitions: Competition[]; generatedAt: string }) {
  const state = useAppState();
  const now = useNow();
  const [openId, setOpenId] = useState<string | null>(null);
  const clock = now ?? Date.parse(generatedAt);
  const open = competitions.filter((c) => isOpen(c, clock));

  const companyBriefs = open
    .filter((c) => (c.organizerKind === "company" || c.organizerKind === "government") && c.field !== "other" && c.type !== "quiz")
    .sort((a, b) => Date.parse(a.deadline) - Date.parse(b.deadline));
  const dataBriefs = open
    .filter((c) => c.field === "data" && c.type !== "quiz" && !companyBriefs.includes(c))
    .sort((a, b) => Date.parse(a.deadline) - Date.parse(b.deadline));
  const opened = openId ? competitions.find((c) => c.id === openId) : undefined;

  return (
    <div className="wrap">
      <div className="section-rule" style={{ marginTop: 0 }}>
        <h2>Company briefs</h2>
        <span className="mono muted" style={{ fontSize: 13 }}>
          {companyBriefs.length}
        </span>
        <span className="section-rule__meta">Real business problems set by companies and public bodies</span>
      </div>
      {companyBriefs.length === 0 && <p className="empty">No company briefs open right now.</p>}
      {companyBriefs.map((c) => (
        <Listing key={c.id} c={c} now={now} saved={state.saved[c.id]} onOpen={setOpenId} />
      ))}

      <div className="section-rule">
        <h2>Data briefs</h2>
        <span className="mono muted" style={{ fontSize: 13 }}>
          {dataBriefs.length}
        </span>
        <span className="section-rule__meta">Analysis you can finish, publish and point to</span>
      </div>
      {dataBriefs.length === 0 && <p className="empty">No data briefs open right now.</p>}
      {dataBriefs.map((c) => (
        <Listing key={c.id} c={c} now={now} saved={state.saved[c.id]} onOpen={setOpenId} />
      ))}

      <div className="section-rule">
        <h2>Virtual job simulations</h2>
        <span className="section-rule__meta">Self-paced, free, with a certificate</span>
      </div>
      <div className="notice" style={{ borderTop: 0 }}>
        <p>
          Forage runs free job simulations built by firms like BCG, Accenture, KPMG and Deloitte. Their site doesn&rsquo;t allow
          automated collection, so we don&rsquo;t copy their catalogue. Search it directly, then add your completion certificate to
          your desk to make it count.
        </p>
        <p style={{ marginTop: 14 }}>
          <a className="btn btn--ghost" href="https://www.theforage.com/" target="_blank" rel="noopener noreferrer">
            Open Forage <IconArrowOut size={12} />
          </a>
        </p>
      </div>

      {opened && <CompetitionDrawer competition={opened} onClose={() => setOpenId(null)} />}
    </div>
  );
}
