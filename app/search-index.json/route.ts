import { getCompetitionsFile } from "@/lib/data";

// A small, static search index for the Ctrl+K palette, built from the listings file at build time.
export function GET() {
  const { competitions } = getCompetitionsFile();
  return Response.json(
    competitions.map((c) => ({ id: c.id, title: c.title, organizer: c.organizer, deadline: c.deadline })),
  );
}
