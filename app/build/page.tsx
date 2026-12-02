import type { Metadata } from "next";
import ComingSoon from "@/components/ComingSoon";

export const metadata: Metadata = { title: "Build & Ship" };

export default function BuildPage() {
  return (
    <ComingSoon
      kicker="D1 · Build & Ship · phase 2"
      title="Ship something real"
      standfirst="The thing that moves a profile most: a product you built, launched and can talk about."
      lede="Build & Ship is being designed in phase 2. Until then, the hackathons and company briefs in Competitions and Live work are the fastest way to ship something with a deadline and an audience."
      plan={[
        "Project ideas matched to Business Analyst, Strategy and Product Analyst roles.",
        "Guided path: idea, PRD, MVP, launch, metrics.",
        "A public log of what you shipped, with links and numbers.",
      ]}
    />
  );
}
