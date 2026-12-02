# Business Upskill

A daily edition for people building careers as **Business Analysts, Strategy and Product Analysts** in India:
live, verified competitions, a desk to track them, and a record of everything you've proven.

**Status: Module 1, Competitions & Live Work.** Skill tracks, Daily, Build & Ship and Pitch Lab are shown as upcoming sections.

## What's here

| Section | What it does |
|---|---|
| Front Page | Your next deadline, what's closing in your field, real company briefs, your proven-activity heatmap |
| Competitions | Every listing that passed the rules, with filters (field, format, who can join, online / in person, free only, closing) |
| Your desk | Interested → Registered → Submitted → Result, plus verified certificates |
| Live work | Company briefs and data briefs from the same verified feed |
| Settings | Roles, backup / restore, start over |

There's no sign-in: everything a user does is saved in their browser (`lib/store.ts`), with download/restore backup.

**Green means proven.** A day on the heatmap turns green only when a certificate or submitted-project link is verified
against the issuer (`app/api/verify-proof/route.ts`). Ticking a status never counts.

## How listings get here

`pipeline/` collects from Unstop, Devfolio, Devpost and HackerEarth every 6 hours (GitHub Actions, `.github/workflows/collect.yml`),
runs every listing through the rules in [`pipeline/RULES.md`](pipeline/RULES.md), and commits `data/competitions.json`.
Vercel redeploys when that file changes. `data/pipeline-report.json` lists everything left out, and why.

```bash
npm run collect        # full run, including dead-link checks
npm run collect:fast   # skip link checks (local development)
npm test               # the test set: must pass before anything is published
```

### Fixing a wrong listing

1. Add the listing to `pipeline/tests/golden.json` with what should have happened.
2. Run `npm test` and watch it fail.
3. Change the rule in `pipeline/checks.ts`, `classify.ts` or `organizer.ts` until it passes, and update `RULES.md`.

## Develop

```bash
npm install
npm run dev
```

Node 22.18+ (the pipeline runs TypeScript directly with Node).

## Deploy (Vercel)

1. On vercel.com, **Add New → Project**, import `shloki-loki/BusinessUpskill`. The defaults (Next.js) are correct.
2. In GitHub, **Settings → Actions → General → Workflow permissions**: choose **Read and write** so the collector can commit fresh listings.
3. Run the **Collect competitions** workflow once from the Actions tab to confirm it works.

## Stack

Next.js 16 (App Router, static pages), TypeScript, hand-written CSS (`app/globals.css`), fonts: Newsreader, IBM Plex Sans, IBM Plex Mono.
