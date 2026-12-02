import type { Metadata } from "next";
import PageHead from "@/components/PageHead";

export const metadata: Metadata = { title: "Skill tracks" };

const TRACKS = [
  ["SQL", "From SELECT to window functions and product-metrics queries. Linked to your LeetCode account, and graded in the browser."],
  ["RCA", "Metric drops, funnel breaks, mixed signals. Structured answers, graded against a rubric."],
  ["Guesstimates", "Top-down, bottom-up, supply-side. India-first problems with sanity-checked ranges."],
  ["Case studies", "Profitability, market entry, growth, pricing. Drawn from official firm practice cases and B-school casebooks."],
  ["Logic & reasoning", "Puzzles and data interpretation, auto-graded."],
  ["Product sense", "North-star metrics, experiments, product improvement questions."],
];

export default function TracksPage() {
  return (
    <>
      <PageHead
        kicker="C1 · Skill tracks · next edition"
        title="Six hard skills, proven by solving"
        standfirst="Each track is levelled from foundations to interview-ready. A question turns green only when you've actually solved it."
      />
      <div className="track-grid">
        {TRACKS.map(([name, desc], i) => (
          <div className="track" key={name}>
            <div className="kicker">Track {String(i + 1).padStart(2, "0")} · in preparation</div>
            <h3>{name}</h3>
            <p>{desc}</p>
            <div className="progress" aria-label="Not started">
              <span style={{ width: "0%" }} />
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
