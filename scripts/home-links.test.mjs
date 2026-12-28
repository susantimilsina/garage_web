import assert from "node:assert/strict";
import { test } from "node:test";
import { GUIDE_LINKS, STATE_LINKS } from "../src/components/BrowseLinks/links.js";
import { buildGuides } from "./guides.mjs";
import { US_STATES, slugify } from "./seo-pages.mjs";

// The guides name the three busiest days
const SLOTS = ["2026-05-01", "2026-05-02", "2026-05-03"].map((date) => ({ date, start_time: "08:00:00" }));

test("the home page links to every guide, and only to guides that exist", () => {
  const sale = { type: "Garage", category: [], available_time_slots: SLOTS };
  const guides = buildGuides([sale], []).map((guide) => guide.path);
  assert.deepEqual(GUIDE_LINKS.map((link) => link.path).sort(), guides.sort());
});

test("home page state links use the same addresses as the state pages", () => {
  const states = new Set(Object.values(US_STATES).map((name) => `/garage-sales/${slugify(name)}/`));
  for (const { path } of STATE_LINKS) assert.ok(states.has(path), path);
  assert.equal(new Set(STATE_LINKS.map((link) => link.path)).size, STATE_LINKS.length);
});
