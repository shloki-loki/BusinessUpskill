import type { Metadata } from "next";
import ComingSoon from "@/components/ComingSoon";

export const metadata: Metadata = { title: "Pitch Lab" };

export default function PitchPage() {
  return (
    <ComingSoon
      kicker="D2 · Pitch Lab · coming soon"
      title="Say it well: your introduction, your projects"
      standfirst="Upload your resume, get a running order for your story, record yourself, and see what to work on."
      lede="Pitch Lab is coming soon. It will be audio-only to start: you record, and it shows your pace, filler words and pauses, plus whether your story followed a clear structure."
      plan={[
        "Resume to running order: what to say first, what to save for questions.",
        "30-second, 90-second and 2-minute versions of your introduction.",
        "Audio feedback: pace, fillers, pauses and structure.",
      ]}
    />
  );
}
