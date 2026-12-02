"use client";

import { longToday } from "@/lib/format";
import { useNow } from "@/lib/useNow";

const LAUNCH = Date.UTC(2026, 11, 2); // first edition: 2 December 2026

export default function PageHead({
  kicker,
  title,
  standfirst,
  children,
}: {
  kicker: string;
  title: string;
  standfirst?: React.ReactNode;
  children?: React.ReactNode;
}) {
  const now = useNow();
  const edition = now ? Math.max(1, Math.floor((now - LAUNCH) / 86400000) + 1) : null;
  return (
    <>
      <div className="dateline">
        <span>
          <strong>{now ? longToday(new Date(now)) : " "}</strong>
        </span>
        <span>{edition ? `Edition No. ${edition} · India` : " "}</span>
      </div>
      <header className="page-head">
        <div className="kicker kicker--accent">{kicker}</div>
        <h1>{title}</h1>
        {standfirst && <p className="page-head__standfirst">{standfirst}</p>}
        {children}
      </header>
    </>
  );
}
