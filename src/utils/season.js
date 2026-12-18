// Holiday design, switched on and off by the visitor's own date, every year:
// Christmas Dec 1-26, New Year Dec 27 - Jan 5, nothing the rest of the year.

export const SEASONS = {
  christmas: {
    key: "christmas",
    message: "Happy Holidays! Find one-of-a-kind gifts nearby.",
    shortMessage: "Happy Holidays! Find unique gifts.",
    cta: { label: "Find sales", to: "/sales" },
    confetti: ["#BC2032", "#368841", "#D9A441", "#FFFFFF"],
  },
  newYear: {
    key: "newYear",
    message: "New year, fresh start. Clear the clutter and post your sale free.",
    shortMessage: "New year? Post your sale free.",
    cta: { label: "Get the app", section: "get_the_app" },
    confetti: ["#255099", "#D9A441", "#8FB0EC", "#BC2032"],
  },
};

const inChristmas = (md) => md >= "12-01" && md <= "12-26";
const inNewYear = (md) => md >= "12-27" || md <= "01-05";

const localDay = (date) =>
  [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");

/** Season for a date, or null. `search` allows ?season=christmas, new-year or off to preview one. */
export const getSeason = (date = new Date(), search = "") => {
  const preview = new URLSearchParams(search).get("season");
  if (preview === "christmas") return SEASONS.christmas;
  if (preview === "new-year") return SEASONS.newYear;
  if (preview === "off") return null;
  const md = localDay(date).slice(5);
  if (inChristmas(md)) return SEASONS.christmas;
  if (inNewYear(md)) return SEASONS.newYear;
  return null;
};

/**
 * Holiday tag for a sale, from the days it still has left: Dec 19-26 or Dec 27 - Jan 5.
 * It describes the dates only; it doesn't claim the seller runs a holiday sale.
 */
export const getHolidayTag = (slots, date = new Date()) => {
  // Outside the season no sale is tagged, so a December sale isn't tagged in July
  if (!getSeason(date)) return null;
  const today = localDay(date);
  // Only this season's dates, not the same days a year later
  const limit = localDay(new Date(date.getFullYear(), date.getMonth(), date.getDate() + 60));
  const days = (Array.isArray(slots) ? slots : [])
    .map((slot) => String(slot?.date ?? slot?.start_date ?? "").slice(0, 10))
    .filter((day) => /^\d{4}-\d{2}-\d{2}$/.test(day) && day >= today && day <= limit)
    .sort();
  for (const day of days) {
    const md = day.slice(5);
    if (md >= "12-19" && md <= "12-26") return { key: "christmas", label: "Christmas week" };
    if (inNewYear(md)) return { key: "newYear", label: "New Year" };
  }
  return null;
};
