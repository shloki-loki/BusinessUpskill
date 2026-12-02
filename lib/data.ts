import "server-only";
import type { CompetitionsFile } from "./competition";
import raw from "@/data/competitions.json";

/** The listings file written by the collector. Bundled at build time; the site redeploys when it changes. */
export function getCompetitionsFile(): CompetitionsFile {
  return raw as unknown as CompetitionsFile;
}
