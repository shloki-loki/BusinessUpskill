"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { relativeTime } from "@/lib/format";
import { useAppState, useHydrated } from "@/lib/store";
import { useNow } from "@/lib/useNow";
import CommandPalette from "./CommandPalette";
import { IconMenu, IconMoon, IconSearch, IconSun } from "./Icons";
import Onboarding from "./Onboarding";

interface NavItem {
  href: string;
  folio: string;
  label: string;
  badge?: string;
  soon?: boolean;
}

const NAV: { group: string; items: NavItem[] }[] = [
  { group: "Today", items: [{ href: "/", folio: "A1", label: "Front Page" }] },
  {
    group: "Opportunities",
    items: [
      { href: "/competitions", folio: "B1", label: "Competitions" },
      { href: "/desk", folio: "B2", label: "Your desk" },
      { href: "/live-work", folio: "B3", label: "Live work" },
    ],
  },
  {
    group: "Practice",
    items: [
      { href: "/tracks", folio: "C1", label: "Skill tracks", badge: "Next edition", soon: true },
      { href: "/daily", folio: "C2", label: "Daily", badge: "Next edition", soon: true },
    ],
  },
  {
    group: "Proof of work",
    items: [
      { href: "/build", folio: "D1", label: "Build & Ship", badge: "Phase 2", soon: true },
      { href: "/pitch", folio: "D2", label: "Pitch Lab", badge: "Coming soon", soon: true },
    ],
  },
];

export default function Shell({
  children,
  generatedAt,
  sourceCount,
}: {
  children: React.ReactNode;
  generatedAt: string;
  sourceCount: number;
}) {
  const pathname = usePathname();
  const state = useAppState();
  const hydrated = useHydrated();
  const now = useNow();
  const [navOpen, setNavOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark" | null>(null);

  const deskCount = Object.keys(state.saved).length;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    const t = document.documentElement.dataset.theme as "light" | "dark" | undefined;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reading the theme the inline script applied before paint
    setTheme(t ?? (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
  }, []);

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("bu:theme", next);
    } catch {
      /* private mode */
    }
    setTheme(next);
  };

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <div className="shell">
      <header className="topbar">
        <button className="icon-btn" onClick={() => setNavOpen(true)} aria-label="Open sections">
          <IconMenu />
        </button>
        <Link href="/" className="brand" style={{ border: 0, padding: 0 }}>
          <div className="brand__name">Business Upskill</div>
        </Link>
        <button className="icon-btn" onClick={() => setPaletteOpen(true)} aria-label="Search">
          <IconSearch />
        </button>
      </header>

      {navOpen && <div className="scrim" onClick={() => setNavOpen(false)} style={{ zIndex: 44 }} />}

      <aside className="sidebar" data-open={navOpen} aria-label="Sections">
        <Link href="/" className="brand" onClick={() => setNavOpen(false)}>
          <div className="brand__name">Business Upskill</div>
          <div className="brand__tag">The daily edition for business careers</div>
        </Link>

        <button className="search-hint" onClick={() => setPaletteOpen(true)}>
          <span style={{ display: "inline-flex", gap: 8, alignItems: "center" }}>
            <IconSearch size={14} /> Search
          </span>
          <kbd>Ctrl K</kbd>
        </button>

        <nav className="nav">
          {NAV.map((g) => (
            <div key={g.group}>
              <div className="nav__group-label">{g.group}</div>
              <ul className="nav__list">
                {g.items.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className={`nav__link${item.soon ? " nav__link--soon" : ""}`}
                      aria-current={isActive(item.href) ? "page" : undefined}
                      onClick={() => setNavOpen(false)}
                    >
                      <span className="nav__folio">{item.folio}</span>
                      <span>{item.label}</span>
                      {item.href === "/desk" && hydrated && deskCount > 0 ? (
                        <span className="nav__folio">{deskCount}</span>
                      ) : item.badge ? (
                        <span className="nav__badge">{item.badge}</span>
                      ) : null}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        <div className="sidebar__foot">
          <button className="linkish" onClick={toggleTheme} style={{ display: "inline-flex", gap: 8, alignItems: "center" }}>
            {theme === "dark" ? <IconSun size={14} /> : <IconMoon size={14} />}
            {theme === "dark" ? "Day edition" : "Night edition"}
          </button>
          <Link href="/settings" className="linkish" onClick={() => setNavOpen(false)}>
            Settings &amp; backup
          </Link>
          <span className="muted" style={{ fontSize: 11.5 }}>
            Listings from {sourceCount} sources · updated {now ? relativeTime(generatedAt, now) : "recently"}
          </span>
        </div>
      </aside>

      <main className="main" id="main">
        {children}
      </main>

      {paletteOpen && <CommandPalette onClose={() => setPaletteOpen(false)} />}
      {hydrated && !state.profile.onboardedAt && <Onboarding />}
    </div>
  );
}
