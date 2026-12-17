import assert from "node:assert/strict";
import { test } from "node:test";
import { ENDED_PAGE_DAYS, buildSalePages, isCityPermit, nextdoorShareUrl, renderSalePage } from "./sale-pages.mjs";

const TODAY = "2026-11-04";
const AUSTIN = "/garage-sales/texas/austin/";
const TEXAS = "/garage-sales/texas/";
const LOCATIONS = new Set(["/garage-sales/", TEXAS, AUSTIN]);

const sale = (overrides = {}) => ({
  id: 7,
  title: "Big <b>moving</b> sale",
  description: "Furniture, tools\nand toys",
  status: "Active",
  type: "Moving",
  transaction_id: "txn-secret",
  category: [{ name: "Furniture" }, { name: "Tools" }],
  images: [{ file: "https://cdn.example.com/a.jpg", thumbnail: "https://cdn.example.com/a_t.jpg" }],
  available_time_slots: [
    { date: "2026-11-07", start_time: "08:00:00", end_time: "14:30:00" },
    { date: "2026-11-08", start_time: "09:00:00", end_time: "12:00:00" },
  ],
  location: {
    locality: "Austin",
    admin_area: "TX",
    throughfare: "123 Oak Street",
    zip_code: "78701",
    latitude: 30.27,
    longitude: -97.74,
  },
  ...overrides,
});

const pastSlot = (date) => ({ available_time_slots: [{ date, start_time: "08:00:00", end_time: "12:00:00" }] });

const addDays = (days) => {
  const date = new Date(`${TODAY}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
};

test("upcoming sales get indexed pages, recently ended ones get noindex pages, old ones none", () => {
  const pages = buildSalePages(
    [
      sale({ id: 1 }),
      sale({ id: 2, ...pastSlot(addDays(-10)) }),
      sale({ id: 3, ...pastSlot(addDays(-ENDED_PAGE_DAYS - 1)) }),
      sale({ id: 4, location: { locality: "Toronto", admin_area: "ON" } }),
      sale({ id: 5, available_time_slots: [] }),
    ],
    TODAY,
    LOCATIONS
  );
  assert.deepEqual(
    pages.map((page) => [page.listing.id, page.upcoming, page.path]),
    [
      [1, true, "/garage-sale/1/"],
      [2, false, "/garage-sale/2/"],
    ]
  );
});

test("an upcoming sale page shows when, where and what, readable without JavaScript", () => {
  const pages = buildSalePages([sale()], TODAY, LOCATIONS);
  const html = renderSalePage(pages[0], pages, TODAY);
  assert.ok(html.includes("<h1>Big &lt;b&gt;moving&lt;/b&gt; sale</h1>"), "seller text is escaped");
  assert.ok(!html.includes("<b>moving</b>"));
  assert.ok(html.includes("November 7, 2026, 8:00 AM to 2:30 PM<br>November 8, 2026, 9:00 AM to 12:00 PM"));
  assert.ok(html.includes("123 Oak Street, Austin, TX 78701"));
  assert.ok(html.includes("Furniture, Tools"));
  assert.ok(html.includes('<link rel="canonical" href="https://findgarageandyardsale.com/garage-sale/7/">'));
  assert.ok(html.includes('<meta name="robots" content="index, follow">'));
  assert.ok(html.includes('content="https://cdn.example.com/a.jpg"'), "sale photo is the share image");
  assert.ok(html.includes('href="/sale/7"'), "links to the app's map view");
  assert.ok(html.includes(`href="${AUSTIN}"`) && html.includes(`href="${TEXAS}"`));
  assert.ok(!html.includes("txn-secret"));
  const description = /<meta name="description" content="([^"]*)">/.exec(html)[1];
  assert.ok(description.length <= 160, description);
});

test("an upcoming sale page carries Event and breadcrumb data", () => {
  const pages = buildSalePages([sale()], TODAY, LOCATIONS);
  const html = renderSalePage(pages[0], pages, TODAY);
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
  const event = blocks.find((block) => block["@type"] === "Event");
  assert.equal(event["@context"], "https://schema.org");
  assert.equal(event.startDate, "2026-11-07");
  assert.equal(event.endDate, "2026-11-08");
  assert.equal(event.url, "https://findgarageandyardsale.com/garage-sale/7/");
  assert.equal(event.location.address.streetAddress, "123 Oak Street");
  assert.equal(event.description, "Furniture, tools\nand toys");
  const crumbs = blocks.find((block) => block["@type"] === "BreadcrumbList").itemListElement.map((item) => item.name);
  assert.deepEqual(crumbs, ["Home", "Garage Sales", "Texas", "Austin", "Big <b>moving</b> sale"]);
});

test("an ended sale page is noindex and leaves out the street address", () => {
  const listings = [sale({ id: 2, ...pastSlot(addDays(-3)) }), sale({ id: 9, title: "Next weekend sale" })];
  const pages = buildSalePages(listings, TODAY, LOCATIONS);
  const html = renderSalePage(pages.find((page) => !page.upcoming), pages, TODAY);
  assert.doesNotMatch(html, /Share to Nextdoor/);
  assert.ok(html.includes('<meta name="robots" content="noindex, follow">'));
  assert.ok(!html.includes('rel="canonical"'));
  assert.ok(html.includes("is over or no longer available"));
  assert.ok(!html.includes("123 Oak Street, Austin, TX 78701"), "no full address for the ended sale");
  assert.ok(html.includes('href="/garage-sale/9/"'), "points to an upcoming sale nearby");
});

test("links only go to location pages that exist", () => {
  const listings = [sale({ id: 3, location: { locality: "Waco", admin_area: "TX" } })];
  const withState = buildSalePages(listings, TODAY, new Set(["/garage-sales/", TEXAS]));
  const html = renderSalePage(withState[0], withState, TODAY);
  assert.ok(!html.includes("/garage-sales/texas/waco/"));
  const noState = buildSalePages(listings, TODAY, new Set(["/garage-sales/"]));
  const bare = renderSalePage(noState[0], noState, TODAY);
  assert.ok(!bare.includes(`href="${TEXAS}"`));
});

test("a cancelled sale with a future date is not treated as upcoming", () => {
  const pages = buildSalePages([sale({ title: "CANCELLED moving sale" })], TODAY, LOCATIONS);
  assert.equal(pages.length, 1);
  assert.equal(pages[0].upcoming, false);
});

test("an upcoming sale page links to Nextdoor's share composer with the sale URL", () => {
  const url = new URL(nextdoorShareUrl("Garage sale in Austin, TX on Sat.", "https://findgarageandyardsale.com/garage-sale/1/"));
  assert.equal(url.origin + url.pathname, "https://nextdoor.com/sharekit/");
  assert.equal(url.searchParams.get("source"), "findgarageandyardsale");
  assert.equal(url.searchParams.get("body"), "Garage sale in Austin, TX on Sat. https://findgarageandyardsale.com/garage-sale/1/");
  const pages = buildSalePages([sale()], TODAY, LOCATIONS);
  const html = renderSalePage(pages[0], pages, TODAY);
  assert.match(html, /href="https:\/\/nextdoor\.com\/sharekit\/\?source=findgarageandyardsale&amp;body=[^"]+findgarageandyardsale\.com%2Fgarage-sale%2F/);
  assert.match(html, />Share to Nextdoor<\/a>/);
});

test("city permit sales are tagged, noindexed and left out of the sitemap list", () => {
  const city = sale({ id: 4100, source: "city_permit" });
  assert.equal(isCityPermit(city), true);
  assert.equal(isCityPermit(sale({ id: 4101 })), false);

  const pages = buildSalePages([city, sale({ id: 4101 })], TODAY, LOCATIONS);
  const [cityPage, sellerPage] = pages;
  const cityHtml = renderSalePage(cityPage, pages, TODAY);
  assert.match(cityHtml, /<span class="tag">City permit<\/span>/);
  assert.match(cityHtml, /<meta name="robots" content="noindex, follow">/);
  assert.doesNotMatch(cityHtml, /rel="canonical"/);

  const sellerHtml = renderSalePage(sellerPage, pages, TODAY);
  assert.doesNotMatch(sellerHtml, /class="tag"/);
  assert.match(sellerHtml, /<meta name="robots" content="index, follow">/);
});
