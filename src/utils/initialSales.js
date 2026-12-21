// The first page of sales is stored in sales.html at build time, so visitors see
// sales straight away while the latest ones load.
export const INITIAL_SALES_ID = "initial-sales";

export const readInitialSales = () => {
  try {
    return JSON.parse(document.getElementById(INITIAL_SALES_ID).textContent);
  } catch {
    return undefined; // Any other page, or opened from a link inside the site
  }
};

const pick = (source, keys) => Object.fromEntries(keys.map((key) => [key, source?.[key]]));

/** Only what the sale cards show. Everything else in the listing stays out of the page. */
export const trimSale = (sale) => ({
  ...pick(sale, ["id", "title", "type", "status", "is_expired", "source"]),
  location: pick(sale.location, [
    "address_line",
    "sub_throughfare",
    "throughfare",
    "sub_locality",
    "locality",
    "sub_admin_area",
    "admin_area",
    "zip_code",
  ]),
  available_time_slots: (sale.available_time_slots ?? []).map((slot) =>
    pick(slot, ["date", "start_time", "end_time"])
  ),
  category: (sale.category ?? []).map((category) => pick(category, ["name"])),
  images: (sale.images ?? []).slice(0, 1).map((image) => pick(image, ["file"])),
});
