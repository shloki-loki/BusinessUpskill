// Runs every case in golden.json through the real pipeline rules. Run with: npm run test:pipeline
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { processCandidates } from "../process.ts";
import { mapDevfolio } from "../sources/devfolio.ts";
import { mapDevpost } from "../sources/devpost.ts";
import { mapHackerEarth } from "../sources/hackerearth.ts";
import { mapUnstop } from "../sources/unstop.ts";
import type { Candidate } from "../types.ts";

interface Case {
  name: string;
  source: "unstop" | "devfolio" | "devpost" | "hackerearth";
  raw: Record<string, unknown>;
  expect: {
    published: boolean;
    reason?: string;
    field?: string;
    type?: string;
    rolesInclude?: string[];
    working?: boolean;
    paid?: boolean;
    deadline?: string;
    organizerKind?: string;
  };
}

const golden = JSON.parse(readFileSync(new URL("./golden.json", import.meta.url), "utf8")) as { now: string; cases: Case[] };
const now = new Date(golden.now);

function toCandidate(c: Case): Candidate {
  switch (c.source) {
    case "unstop":
      return mapUnstop(c.raw);
    case "devfolio":
      return mapDevfolio(c.raw);
    case "devpost":
      return mapDevpost(c.raw, now);
    case "hackerearth":
      return mapHackerEarth(c.raw);
  }
}

for (const c of golden.cases) {
  test(c.name, () => {
    const { published, rejected } = processCandidates([toCandidate(c)], now);
    if (!c.expect.published) {
      assert.equal(published.length, 0, "expected the listing to be left out");
      if (c.expect.reason) assert.equal(rejected[0]?.reason, c.expect.reason);
      return;
    }
    assert.equal(published.length, 1, `expected it to be published, got rejected: ${rejected[0]?.reason}`);
    const p = published[0];
    if (c.expect.field) assert.equal(p.field, c.expect.field);
    if (c.expect.type) assert.equal(p.type, c.expect.type);
    if (c.expect.working !== undefined) assert.equal(p.eligibility.working, c.expect.working);
    if (c.expect.paid !== undefined) assert.equal(p.fee.paid, c.expect.paid);
    if (c.expect.deadline) assert.equal(p.deadline, c.expect.deadline);
    if (c.expect.organizerKind) assert.equal(p.organizerKind, c.expect.organizerKind);
    for (const r of c.expect.rolesInclude ?? []) assert.ok(p.roles.includes(r as never), `missing role ${r}`);
    assert.ok(p.trust.length > 0, "published listings must say why they are trusted");
    assert.ok(p.summary.length > 20, "published listings need a summary");
  });
}

test("the same event on two platforms appears once", () => {
  const a = mapUnstop({
    id: 9001, title: "Hacksprint 3.0", type: "hackathons", region: "online", isPaid: false, registerCount: 2000,
    seo_url: "https://unstop.com/hackathons/hacksprint-9001", organisation: { name: "Indian Institute of Technology (IIT), Delhi" },
    regnRequirements: { end_regn_dt: "2026-12-28T23:59:00+05:30" },
  });
  const b = mapDevfolio({
    uuid: "x9", name: "Hacksprint 3.0", slug: "hacksprint-3", verified: true, private: false, is_online: true, participants_count: 300,
    hackathon_setting: { reg_ends_at: "2026-12-28T18:29:00+00:00" },
  });
  const { published, rejected } = processCandidates([a, b], now);
  assert.equal(published.length, 1);
  assert.equal(published[0].source, "unstop", "keeps the listing with more registrations");
  assert.equal(rejected[0].reason, "duplicate");
});
