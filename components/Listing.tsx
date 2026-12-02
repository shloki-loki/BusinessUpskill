"use client";

import { FIELD_LABEL, TYPE_LABEL, type Competition } from "@/lib/competition";
import { formatPrize, modeText, shortDate, teamText, timeLeft } from "@/lib/format";
import { STATUS_LABEL, type SavedItem } from "@/lib/store";
import { IconArrowOut } from "./Icons";

export default function Listing({
  c,
  now,
  saved,
  onOpen,
}: {
  c: Competition;
  now: number | null;
  saved?: SavedItem;
  onOpen: (id: string) => void;
}) {
  const left = now ? timeLeft(c.deadline, now) : null;
  const prize = formatPrize(c.prize);
  const who =
    c.eligibility.students && c.eligibility.working ? "Students & professionals" : c.eligibility.working ? "Professionals" : "Students";

  return (
    <article className="listing" onClick={() => onOpen(c.id)}>
      <div className="listing__when">
        <div className={`listing__left${left?.urgent ? " listing__left--urgent" : ""}`}>{left ? left.text : "·"}</div>
        <div className="listing__date">Closes {shortDate(c.deadline)}</div>
      </div>

      <div className="listing__body">
        <div className="listing__meta-top">
          {c.field !== "other" && <span className="tag tag--field">{FIELD_LABEL[c.field]}</span>}
          <span className="tag">{TYPE_LABEL[c.type]}</span>
          {c.fee.paid && <span className="tag tag--fee">Entry fee</span>}
          {saved && <span className="listing__saved">· {STATUS_LABEL[saved.status]}</span>}
        </div>
        <h3>
          <button
            className="listing__title"
            onClick={(e) => {
              e.stopPropagation();
              onOpen(c.id);
            }}
          >
            {c.title}
          </button>
        </h3>
        <div className="listing__org">{c.organizer}</div>
        <div className="listing__facts">
          <span>{modeText(c)}</span>
          <span>{teamText(c.team)}</span>
          <span>{who}</span>
          {c.registrations ? <span className="mono">{c.registrations.toLocaleString("en-IN")} registered</span> : null}
        </div>
      </div>

      <div className="listing__right">
        <div className="listing__prize">
          {prize ?? <span className="muted">·</span>}
          <small>{prize ? "Prize pool" : c.prize.text ? c.prize.text.split(" · ")[0] : "Prizes on site"}</small>
        </div>
        <a
          className="btn btn--ghost btn--small"
          href={c.officialUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
        >
          Register <IconArrowOut size={12} />
        </a>
      </div>
    </article>
  );
}
