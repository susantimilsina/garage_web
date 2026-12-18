import { test } from "node:test";
import assert from "node:assert/strict";
import { getHolidayTag, getSeason } from "../src/utils/season.js";

const on = (year, month, day) => new Date(year, month - 1, day, 12);
const slots = (...days) => days.map((date) => ({ date }));

test("the design switches on and off by date", () => {
  const key = (...d) => getSeason(on(...d))?.key ?? null;
  assert.equal(key(2026, 11, 30), null);
  assert.equal(key(2026, 12, 1), "christmas");
  assert.equal(key(2026, 12, 26), "christmas");
  assert.equal(key(2026, 12, 27), "newYear");
  assert.equal(key(2027, 1, 5), "newYear");
  assert.equal(key(2027, 1, 6), null);
  assert.equal(key(2027, 12, 20), "christmas");
});

test("?season= previews a design on any date", () => {
  assert.equal(getSeason(on(2026, 7, 4), "?season=christmas").key, "christmas");
  assert.equal(getSeason(on(2026, 7, 4), "?season=new-year").key, "newYear");
  assert.equal(getSeason(on(2026, 12, 20), "?season=off"), null);
  assert.equal(getSeason(on(2026, 12, 20), "?season=junk").key, "christmas");
});

test("sales are tagged by the sale days they have left", () => {
  const tag = (days, ...d) => getHolidayTag(slots(...days), on(...d))?.label ?? null;
  assert.equal(tag(["2026-12-19"], 2026, 12, 18), "Christmas week");
  assert.equal(tag(["2026-12-18"], 2026, 12, 18), null);
  assert.equal(tag(["2026-12-18", "2026-12-19"], 2026, 12, 18), "Christmas week");
  assert.equal(tag(["2026-12-26", "2026-12-27"], 2026, 12, 27), "New Year");
  assert.equal(tag(["2027-01-02"], 2026, 12, 18), "New Year");
  assert.equal(tag(["2027-01-15"], 2026, 12, 18), null);
  assert.equal(tag(["2026-12-19"], 2026, 12, 20), null, "already over");
  assert.equal(tag(["2026-12-20"], 2026, 11, 20), null, "before the season");
  assert.equal(tag(["2027-12-20"], 2026, 12, 20), null, "next year's dates");
  assert.equal(getHolidayTag(undefined, on(2026, 12, 20)), null);
  assert.equal(getHolidayTag([{ date: null }], on(2026, 12, 20)), null);
});
