import type { Metadata } from "next";
import LiveWork from "@/components/LiveWork";
import PageHead from "@/components/PageHead";
import { getCompetitionsFile } from "@/lib/data";

export const metadata: Metadata = { title: "Live work" };

export default function LiveWorkPage() {
  const file = getCompetitionsFile();
  return (
    <>
      <PageHead
        kicker="B3 · Live work"
        title="Work on real problems before anyone hires you to"
        standfirst="Briefs set by companies and public bodies, and data problems you can solve in the open. Finish one and you have something real to show."
      />
      <LiveWork competitions={file.competitions} generatedAt={file.generatedAt} />
    </>
  );
}
