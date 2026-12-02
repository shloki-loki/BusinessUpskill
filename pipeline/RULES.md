# Competition listing rules

This is the rulebook the collector follows. Each rule is enforced in code
(`pipeline/checks.ts`) and covered by a case in `pipeline/tests/golden.json`.
**When a wrong listing slips through, or a good one is left out, add it to the test set first, then change the rule.**

The guiding principle: **when unsure, leave it out.** Fewer listings beat wrong ones.

## Sources

| Source | What we read | Allowed by its robots.txt |
|---|---|---|
| Unstop | `/api/public/opportunity/search-result` (competitions, hackathons, quizzes) | Yes, `/api/public/*` is allowed |
| Devfolio | Public hackathon search API | Yes, everything allowed |
| Devpost | `/api/hackathons` (open and upcoming) | Yes, everything allowed |
| HackerEarth | Public events feed | Yes |

Not collected automatically: **Forage** and **Internshala** (their robots.txt disallows the pages we'd need), **Kaggle** (needs a free API key, coming next), **MLH** and **Hack2skill** (pages need a browser to render; coming next).

## A listing is left out if

1. **No title or no named organizer.**
2. **Not actually a competition:** webinars, workshops, courses, bootcamps, ambassador programmes, internships, hiring drives, calls for papers or articles.
3. **No usable deadline**, or registration closes **within 2 hours** of collection.
4. **Registration link is not on the official site** of the source (`unstop.com`, `*.devfolio.co`, `*.devpost.com`, `www.hackerearth.com`), or isn't `https`.
5. **Invite-only or private.**
6. **Only for school students.**
7. **In person outside India.** (Online events anywhere are kept.)
8. **Not enough evidence it is genuine.** It is kept only if at least one of these is true:
   - the organizer is recognised (an IIM/IIT/known college or university, a known company, or a government body);
   - the platform verified, featured or runs it (Devfolio-verified, Devpost-managed or featured, HackerEarth's hand-picked feed);
   - for unknown organizers, the crowd vouches for it: **free to enter** and either **1,000+ registrations**, or **250+ registrations with ₹10,000+ in cash prizes**. On Devpost: 200+ registrations.
9. **Duplicate:** the same event on two platforms (same title, deadlines within 3 days). We keep the listing with more registrations.
10. **Dead link:** the registration page doesn't load (checked when first seen and again at least daily).

## What we publish

- A **summary written from structured facts** (type, organizer, team size, mode, eligibility), never copied text.
- **Why we trust it** (shown in the detail panel).
- **Entry fees are always labelled.** The site's "Free only" filter is on by default.
- **Deadlines are conservative.** When a source gives only a date, we use the start of that day (UTC).

## Ranking

Listings are classified as **business, product, data** or **other** from the source's own categories and the title.
Business, product and data appear first as "Your field". Everything else genuine appears under "Also open".

## Safety nets

- A source that fails keeps its previous listings (still removed once their deadline passes).
- If a run would publish **60% fewer listings** than the last one, it refuses to publish and the GitHub Action fails, so a broken source can never empty the site.
- The test set must pass before every scheduled run publishes.
