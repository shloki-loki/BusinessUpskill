import type { Metadata } from "next";
import Desk from "@/components/Desk";
import PageHead from "@/components/PageHead";
import { getCompetitionsFile } from "@/lib/data";

export const metadata: Metadata = { title: "Your desk" };

export default function DeskPage() {
  return (
    <>
      <PageHead
        kicker="B2 · Your desk"
        title="Your desk"
        standfirst="Everything you've shortlisted, entered and finished, with proof. Saved in this browser; back it up from Settings."
      />
      <Desk competitions={getCompetitionsFile().competitions} />
    </>
  );
}
