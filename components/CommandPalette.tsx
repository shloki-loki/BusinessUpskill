"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNow } from "@/lib/useNow";

interface IndexItem {
  id: string;
  title: string;
  organizer: string;
  deadline: string;
}

const PAGES = [
  { href: "/", label: "Front Page" },
  { href: "/competitions", label: "Competitions" },
  { href: "/desk", label: "Your desk" },
  { href: "/live-work", label: "Live work" },
  { href: "/tracks", label: "Skill tracks" },
  { href: "/daily", label: "Daily" },
  { href: "/build", label: "Build & Ship" },
  { href: "/pitch", label: "Pitch Lab" },
  { href: "/settings", label: "Settings & backup" },
];

let indexCache: IndexItem[] | null = null;

export default function CommandPalette({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [index, setIndex] = useState<IndexItem[]>(indexCache ?? []);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const now = useNow();

  useEffect(() => {
    inputRef.current?.focus();
    if (indexCache) return;
    fetch("/search-index.json")
      .then((r) => r.json())
      .then((d: IndexItem[]) => {
        indexCache = d;
        setIndex(d);
      })
      .catch(() => {});
  }, []);

  const results = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    const pages = PAGES.filter((p) => words.every((w) => p.label.toLowerCase().includes(w)));
    const comps = words.length
      ? index
          .filter((c) => !now || Date.parse(c.deadline) > now)
          .filter((c) => {
            const hay = `${c.title} ${c.organizer}`.toLowerCase();
            return words.every((w) => hay.includes(w));
          })
          .slice(0, 8)
      : [];
    return [
      ...pages.map((p) => ({ key: p.href, label: p.label, hint: "Page", go: () => router.push(p.href) })),
      ...comps.map((c) => ({
        key: c.id,
        label: c.title,
        hint: c.organizer,
        go: () => {
          if (window.location.pathname === "/competitions") {
            window.dispatchEvent(new CustomEvent("bu:open", { detail: c.id }));
          } else {
            router.push(`/competitions?open=${encodeURIComponent(c.id)}`);
          }
        },
      })),
    ];
  }, [q, index, router, now]);

  const choose = (i: number) => {
    results[i]?.go();
    onClose();
  };

  return (
    <>
      <div className="scrim" onClick={onClose} />
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label="Search"
        onKeyDown={(e) => {
          if (e.key === "Escape") onClose();
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setActive((a) => Math.min(a + 1, results.length - 1));
          }
          if (e.key === "ArrowUp") {
            e.preventDefault();
            setActive((a) => Math.max(a - 1, 0));
          }
          if (e.key === "Enter") choose(active);
        }}
      >
        <input
          ref={inputRef}
          className="palette__input"
          placeholder="Search competitions, organizers, pages…"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setActive(0);
          }}
        />
        <ul className="palette__list">
          {results.length === 0 && <li className="empty" style={{ padding: 24 }}>Nothing matches that yet.</li>}
          {results.map((r, i) => (
            <li key={r.key}>
              <button className="palette__item" data-active={i === active} onMouseEnter={() => setActive(i)} onClick={() => choose(i)}>
                <span>{r.label}</span>
                <small>{r.hint}</small>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
