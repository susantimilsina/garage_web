const toDay = (d) =>
  [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");

/** Default dates for the sales list: today onward. An empty end date means no limit. */
export const getDefaultDateRange = (today = new Date()) => ({
  startDate: toDay(today),
  endDate: "",
});

/**
 * Date filters for the sales API. It ignores a date sent without the other and
 * returns every sale ever posted, so when only one is set this fills in the other.
 */
export const toApiDateRange = (startDate, endDate, today = new Date()) => {
  if (!startDate && !endDate) return {};
  const nextYear = toDay(new Date(today.getFullYear() + 1, today.getMonth(), today.getDate()));
  return {
    start_date: startDate || "2000-01-01",
    // A start date further out than that still needs an end date after it
    end_date: endDate || (startDate > nextYear ? "2100-01-01" : nextYear),
  };
};
