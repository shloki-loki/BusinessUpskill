import type { Metadata } from "next";
import ComingSoon from "@/components/ComingSoon";

export const metadata: Metadata = { title: "Daily" };

export default function DailyPage() {
  return (
    <ComingSoon
      kicker="C2 · Daily · next edition"
      title="Four problems a day, the same for everyone"
      standfirst="One SQL, one RCA, one guesstimate, one case or puzzle. Solve them, keep your streak."
      lede="The Daily arrives with the Skill tracks. Every reader gets the same set each morning, so you can compare approaches once you've submitted yours."
      plan={[
        "SQL: runs in your browser and is graded instantly against the expected result.",
        "RCA and guesstimates: write your structure, get it scored against a rubric.",
        "Streaks count only solved problems, never opened ones.",
      ]}
    />
  );
}
