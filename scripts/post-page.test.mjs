import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";
import { nationalStats } from "./guides.mjs";
import { renderPostPage } from "./post-page.mjs";

const listing = (id, dates) => ({
  id,
  available_time_slots: dates.map((date) => ({ date, start_time: "08:00:00", end_time: "14:00:00" })),
});
const html = renderPostPage(
  nationalStats([listing(1, ["2026-05-02"]), listing(2, ["2026-06-06", "2026-06-07"]), listing(3, ["2026-08-01"])])
);

test("stays out of search results", () => {
  assert.match(html, /<meta name="robots" content="noindex, follow">/);
});

test("uses our own listing numbers", () => {
  assert.match(html, /the 3 sales on/);
  assert.match(html, /Saturday is the busiest day/);
  assert.doesNotMatch(html, /undefined|NaN/);
});

test("both stores are linked at the top and bottom, and tagged", () => {
  assert.equal(html.match(/data-store="app-store"/g).length, 2);
  assert.equal(html.match(/data-store="google-play"/g).length, 2);
  assert.equal(html.match(/utm_campaign=post_page/g).length, 4);
});

test("the files that taps are counted with exist", () => {
  for (const name of ["view", "app-store", "google-play"]) assert.ok(existsSync(`public/tap/${name}.txt`));
});

test("sets no cookies and calls no outside tracker", () => {
  assert.doesNotMatch(html, /document\.cookie|localStorage|googletagmanager|fbevents/);
});
