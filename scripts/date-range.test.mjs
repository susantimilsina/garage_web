import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefaultDateRange, toApiDateRange } from "../src/utils/dateRange.js";

const today = new Date(2026, 11, 18, 23, 30);

test("the sales list starts today with no end date", () => {
  assert.deepEqual(getDefaultDateRange(today), { startDate: "2026-12-18", endDate: "" });
});

test("the API always gets both dates or neither", () => {
  assert.deepEqual(toApiDateRange("2026-12-18", "", today), {
    start_date: "2026-12-18",
    end_date: "2027-12-18",
  });
  assert.deepEqual(toApiDateRange("", "2026-12-20", today), {
    start_date: "2000-01-01",
    end_date: "2026-12-20",
  });
  assert.deepEqual(toApiDateRange("2026-12-01", "2026-12-05", today), {
    start_date: "2026-12-01",
    end_date: "2026-12-05",
  });
  assert.equal(toApiDateRange("2028-01-01", "", today).end_date, "2100-01-01");
  assert.deepEqual(toApiDateRange("", "", today), {});
});
