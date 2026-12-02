import type { Metadata } from "next";
import CompetitionBoard from "@/components/CompetitionBoard";
import PageHead from "@/components/PageHead";
import { getCompetitionsFile } from "@/lib/data";

export const metadata: Metadata = { title: "Competitions" };

export default function CompetitionsPage() {
  const file = getCompetitionsFile();
  return (
    <>
      <PageHead
        kicker="B1 · Competitions"
        title="Every genuine competition worth your weekend"
        standfirst="Case competitions, hackathons, data challenges and B-school contests from across India and online. Checked every six hours: deadlines, official links, and who's behind them."
      />
      <CompetitionBoard competitions={file.competitions} generatedAt={file.generatedAt} sources={file.sources} />
    </>
  );
}
