"use client";

import { useEffect, useMemo, useState } from "react";
import { FIELD_LABEL, SOURCE_LABEL, TYPE_LABEL, type Competition, type CompetitionType, type Field } from "@/lib/competition";
import { DEFAULT_FILTERS, inYourField, matches, sortList, type Filters } from "@/lib/filter";
import { relativeTime, timeLeft } from "@/lib/format";
import { useAppState, useHydrated } from "@/lib/store";
import { useNow } from "@/lib/useNow";
import CompetitionDrawer from "./CompetitionDrawer";
import { IconFilter, IconSearch } from "./Icons";
import Listing from "./Listing";

const FILTER_KEY = "bu:filters";
const PAGE = 30;

const FIELDS: Field[] = ["business", "product", "data", "other"];
const TYPES: CompetitionType[] = ["case", "bschool", "innovation", "data", "hackathon", "quiz", "other"];

export default function CompetitionBoard({
  competitions,
  generatedAt,
  sources,
}: {
  competitions: Competition[];
  generatedAt: string;
  sources: { id: Competition["source"]; published: number }[];
}) {
  const state = useAppState();
  const hydrated = useHydrated();
  const now = useNow();
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
  const [openId, setOpenId] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [limitYours, setLimitYours] = useState(PAGE);
  const [limitOther, setLimitOther] = useState(PAGE);

  // Restore this viewer's last filters, or start from their profile.
  useEffect(() => {
    if (!hydrated) return;
    let restored: Partial<Filters> | null = null;
    try {
      restored = JSON.parse(localStorage.getItem(FILTER_KEY) ?? "null");
    } catch {
      restored = null;
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time restore from browser storage after hydration
    setFilters(
      restored
        ? { ...DEFAULT_FILTERS, ...restored, q: "" }
        : { ...DEFAULT_FILTERS, join: state.profile.status === "working" ? "working" : "any" },
    );
    // Deep link from search: /competitions?open=<id>
    const open = new URLSearchParams(window.location.search).get("open");
    if (open) setOpenId(open);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated]);

  useEffect(() => {
    const onOpen = (e: Event) => setOpenId((e as CustomEvent<string>).detail);
    window.addEventListener("bu:open", onOpen);
    return () => window.removeEventListener("bu:open", onOpen);
  }, []);

  const update = (patch: Partial<Filters>) => {
    setFilters((f) => {
      const next = { ...f, ...patch };
      try {
        localStorage.setItem(FILTER_KEY, JSON.stringify({ ...next, q: "" }));
      } catch {
        /* storage blocked */
      }
      return next;
    });
    setLimitYours(PAGE);
    setLimitOther(PAGE);
  };

  const clock = now ?? Date.parse(generatedAt);
  const open = useMemo(() => competitions.filter((c) => Date.parse(c.deadline) > clock), [competitions, clock]);
  const filtered = useMemo(() => sortList(open.filter((c) => matches(c, filters, clock)), filters.sort), [open, filters, clock]);

  const count = (patch: Partial<Filters>) => open.filter((c) => matches(c, { ...filters, ...patch }, clock)).length;

  const roles = state.profile.roles;
  const yours = filtered.filter((c) => inYourField(c, roles));
  const others = filtered.filter((c) => !inYourField(c, roles));
  const closingSoon = sortList(
    filtered.filter((c) => Date.parse(c.deadline) - clock < 48 * 3600e3),
    "deadline",
  ).slice(0, 10);

  const cities = useMemo(
    () => [...new Set(open.filter((c) => c.mode !== "online" && c.city).map((c) => c.city!))].sort(),
    [open],
  );

  const opened = openId ? competitions.find((c) => c.id === openId) : undefined;
  const toggleIn = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  const activeFilterCount =
    filters.fields.length + filters.types.length + (filters.join !== "any" ? 1 : 0) + (filters.mode !== "any" ? 1 : 0) + (filters.within !== "any" ? 1 : 0);

  return (
    <div className="board">
      <div className="filters">
        <div className="filters__top">
          <label className="filters__search">
            <span className="visually-hidden">Search competitions</span>
            <IconSearch size={15} />
            <input
              className="input"
              placeholder="Search by name, organizer or topic"
              value={filters.q}
              onChange={(e) => update({ q: e.target.value })}
            />
          </label>
          <label className="toggle">
            <input type="checkbox" checked={filters.freeOnly} onChange={(e) => update({ freeOnly: e.target.checked })} />
            Free only
          </label>
          <select
            className="select"
            style={{ width: "auto" }}
            value={filters.sort}
            onChange={(e) => update({ sort: e.target.value as Filters["sort"] })}
            aria-label="Sort"
          >
            <option value="deadline">Closing soonest</option>
            <option value="prize">Biggest prize</option>
            <option value="popular">Most registered</option>
            <option value="new">Newest listed</option>
          </select>
          <button className="btn btn--ghost btn--small filters__toggle-mobile" onClick={() => setShowFilters((s) => !s)}>
            <IconFilter size={14} /> Filters{activeFilterCount ? ` (${activeFilterCount})` : ""}
          </button>
        </div>

        <div className="filters__more" data-open={showFilters}>
          <div className="seg" role="group" aria-label="Field">
            <span className="seg__label">Field</span>
            <button className="seg__opt" aria-pressed={!filters.fields.length} onClick={() => update({ fields: [] })}>
              All
            </button>
            {FIELDS.map((f) => (
              <button key={f} className="seg__opt" aria-pressed={filters.fields.includes(f)} onClick={() => update({ fields: toggleIn(filters.fields, f) })}>
                {FIELD_LABEL[f]}
                <span className="seg__count">{count({ fields: [f] })}</span>
              </button>
            ))}
          </div>
          <div className="seg" role="group" aria-label="Format">
            <span className="seg__label">Format</span>
            <button className="seg__opt" aria-pressed={!filters.types.length} onClick={() => update({ types: [] })}>
              All
            </button>
            {TYPES.map((t) => (
              <button key={t} className="seg__opt" aria-pressed={filters.types.includes(t)} onClick={() => update({ types: toggleIn(filters.types, t) })}>
                {TYPE_LABEL[t]}
                <span className="seg__count">{count({ types: [t] })}</span>
              </button>
            ))}
          </div>
          <div className="seg" role="group" aria-label="Who can join">
            <span className="seg__label">Who can join</span>
            {(
              [
                ["any", "Anyone"],
                ["working", "Working professionals"],
                ["students", "Students"],
              ] as const
            ).map(([v, l]) => (
              <button key={v} className="seg__opt" aria-pressed={filters.join === v} onClick={() => update({ join: v })}>
                {l}
                {v !== "any" && <span className="seg__count">{count({ join: v })}</span>}
              </button>
            ))}
          </div>
          <div className="seg" role="group" aria-label="Where">
            <span className="seg__label">Where</span>
            {(
              [
                ["any", "Anywhere"],
                ["online", "Online"],
                ["inperson", "In person"],
              ] as const
            ).map(([v, l]) => (
              <button key={v} className="seg__opt" aria-pressed={filters.mode === v} onClick={() => update({ mode: v, city: "" })}>
                {l}
              </button>
            ))}
            {filters.mode === "inperson" && (
              <select className="select" style={{ width: "auto", padding: "3px 8px" }} value={filters.city} onChange={(e) => update({ city: e.target.value })} aria-label="City">
                <option value="">All cities</option>
                {cities.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            )}
          </div>
          <div className="seg" role="group" aria-label="Closing">
            <span className="seg__label">Closing</span>
            {(
              [
                ["any", "Any time"],
                ["48h", "In 48 hours"],
                ["week", "This week"],
                ["month", "This month"],
              ] as const
            ).map(([v, l]) => (
              <button key={v} className="seg__opt" aria-pressed={filters.within === v} onClick={() => update({ within: v })}>
                {l}
              </button>
            ))}
          </div>
        </div>

        <div className="note" style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
          <span>
            <span className="mono">{filtered.length}</span> of <span className="mono">{open.length}</span> open listings
            {filters.freeOnly && open.some((c) => c.fee.paid) ? " · paid entries hidden" : ""}
          </span>
          <span>
            From {sources.filter((s) => s.published > 0).map((s) => SOURCE_LABEL[s.id]).join(", ")} · checked{" "}
            {now ? relativeTime(generatedAt, now) : "recently"}
          </span>
        </div>
      </div>

      {closingSoon.length > 0 && (
        <div className="closing-strip">
          <div className="closing-strip__label">Closing in 48h</div>
          <div className="closing-strip__items">
            {closingSoon.map((c) => (
              <button key={c.id} className="closing-card" onClick={() => setOpenId(c.id)}>
                <span className="closing-card__time">{now ? timeLeft(c.deadline, now).text : "·"} left</span>
                <span className="closing-card__title">{c.title}</span>
                <span className="closing-card__org">{c.organizer}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <Section
        title="Your field"
        meta={roles.length ? "Business, product & data · matched to your roles" : "Business, product & data"}
        items={yours}
        limit={limitYours}
        onMore={() => setLimitYours((l) => l + PAGE)}
        now={now}
        saved={state.saved}
        onOpen={setOpenId}
        empty="Nothing in your field matches these filters. Try widening them."
      />
      <Section
        title="Also open"
        meta="Genuine, but outside your field: good for building and shipping"
        items={others}
        limit={limitOther}
        onMore={() => setLimitOther((l) => l + PAGE)}
        now={now}
        saved={state.saved}
        onOpen={setOpenId}
        empty="Nothing else matches these filters."
      />

      {opened && <CompetitionDrawer competition={opened} onClose={() => setOpenId(null)} />}
    </div>
  );
}

function Section({
  title,
  meta,
  items,
  limit,
  onMore,
  now,
  saved,
  onOpen,
  empty,
}: {
  title: string;
  meta: string;
  items: Competition[];
  limit: number;
  onMore: () => void;
  now: number | null;
  saved: ReturnType<typeof useAppState>["saved"];
  onOpen: (id: string) => void;
  empty: string;
}) {
  return (
    <section>
      <div className="section-rule">
        <h2>{title}</h2>
        <span className="mono muted" style={{ fontSize: 13 }}>
          {items.length}
        </span>
        <span className="section-rule__meta">{meta}</span>
      </div>
      {items.length === 0 && <p className="empty">{empty}</p>}
      {items.slice(0, limit).map((c) => (
        <Listing key={c.id} c={c} now={now} saved={saved[c.id]} onOpen={onOpen} />
      ))}
      {items.length > limit && (
        <div className="more-row">
          <button className="btn btn--ghost" onClick={onMore}>
            Show {Math.min(PAGE, items.length - limit)} more of {items.length - limit}
          </button>
        </div>
      )}
    </section>
  );
}
