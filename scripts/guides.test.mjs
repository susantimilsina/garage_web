import assert from "node:assert/strict";
import { test } from "node:test";
import { buildGuides, nationalStats, pricingStats, renderGuidePage, renderGuidesIndex } from "./guides.mjs";
import {
  buildLocations,
  fitDescription,
  renderCityPage,
  renderDirectoryPage,
  renderNotFoundPage,
  renderDeleteAccountPage,
  renderStatePage,
  withBrand,
} from "./seo-pages.mjs";

const TODAY = "2026-11-06";

const listing = (id, date, start_time = "08:00:00", extraDates = []) => ({
  id,
  title: `Sale ${id}`,
  status: "Expired",
  type: "Garage",
  category: [],
  available_time_slots: [date, ...extraDates].map((d) => ({ date: d, start_time, end_time: "14:00:00" })),
  location: { locality: "Austin", admin_area: "TX", throughfare: "1 Private Lane", latitude: 30, longitude: -97 },
});

// 2026-10-03 is a Saturday, 2026-10-04 a Sunday, 2026-10-02 a Friday
const LISTINGS = [
  listing(1, "2026-10-03"),
  listing(2, "2026-10-03", "09:00:00"),
  listing(3, "2026-10-03", "07:00:00", ["2026-10-04"]),
  listing(4, "2026-10-02", "10:00:00"),
  listing(5, "2026-05-04"),
];

test("national stats come from the listings", () => {
  const stats = nationalStats(LISTINGS);
  assert.equal(stats.listings, 5);
  assert.equal(stats.saleDays, 6);
  assert.deepEqual(stats.days[0], { day: "Saturday", share: 50 });
  assert.equal(stats.busiestMonths[0], "October");
  assert.equal(stats.multiDayShare, 20);
  assert.equal(stats.earlyStartShare, 83);
  assert.equal(stats.topStartHours[0], "8 AM");
});

test("guides render with article, FAQ, and breadcrumb data", () => {
  const states = buildLocations(LISTINGS, TODAY);
  for (const guide of buildGuides(LISTINGS, states)) {
    const html = renderGuidePage(guide, TODAY);
    const blocks = [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
    assert.deepEqual(blocks.map((b) => b["@type"]), ["BreadcrumbList", "Article", "FAQPage"]);
    assert.equal(blocks[1].dateModified, TODAY);
    assert.ok(html.includes(`rel="canonical" href="https://findgarageandyardsale.com${guide.path}"`));
    // The pricing guide talks about item prices, but no guide should suggest posting costs money
    if (!guide.slug.includes("price")) assert.ok(!html.includes("$"), "guides shouldn't mention prices");
    assert.ok(!/\$\d+ to post|posting (costs|fee)/i.test(html));
    assert.ok(!html.includes("1 Private Lane"));
    assert.ok(!html.includes("undefined") && !html.includes("NaN"));
    // The posting and finding guides quote the busiest months from listings
    if (/post-a-garage|garage-sales-near-me/.test(guide.slug)) {
      assert.ok(/have been [A-Z][a-z]+(, [A-Z][a-z]+)*,? and [A-Z][a-z]+\./.test(html) || /have been [A-Z][a-z]+\./.test(html));
    }
  }
});

test("posting guide matches the app's limits and says posting is free", () => {
  const [post] = buildGuides(LISTINGS, buildLocations(LISTINGS, TODAY));
  const html = renderGuidePage(post, TODAY);
  assert.equal(post.path, "/guides/how-to-post-a-garage-sale-online-free/");
  assert.ok(html.includes("up to 4 photos"));
  assert.ok(html.includes("up to 7 sale dates"));
  assert.ok(html.includes("Posting is free"));
});

test("sale types guide uses listing data and links to the other guides", () => {
  const typed = [
    ...LISTINGS,
    { ...listing(6, "2026-10-03"), type: "Yard", title: "Multi-family estate sale", description: "Moving, everything goes" },
    { ...listing(7, "2026-10-03"), type: "Yard", description: "Neighborhood sale" },
  ];
  const guides = buildGuides(typed, buildLocations(typed, TODAY));
  const types = guides.find((guide) => guide.slug === "garage-sale-vs-yard-sale-vs-estate-sale");
  assert.ok(types, "sale types guide is built");
  assert.equal(types.path, "/guides/garage-sale-vs-yard-sale-vs-estate-sale/");
  const html = renderGuidePage(types, TODAY);
  // 5 of 7 listings are garage sales, 2 are yard sales
  assert.ok(html.includes("Of 7 sales listed, 71% were posted as garage sales and 29% as yard sales"));
  assert.ok(html.includes("1 of 7 listings mention an estate sale"));
  assert.ok(html.includes("1 listings on Find Garage and Yard Sale mention moving"));
  assert.ok(html.includes("1 listings describe themselves as multi-family"));
  assert.ok(html.includes("1 listings mention a neighborhood or community sale"));
  for (const href of ["/sales", "/garage-sales/", "/guides/how-to-price-garage-sale-items/", "/guides/how-to-post-a-garage-sale-online-free/"]) {
    assert.ok(html.includes(`href="${href}"`), `links to ${href}`);
  }
  assert.ok(renderGuidesIndex(guides, TODAY).includes(types.path));
});

test("finding guide links to sales, locations, and states", () => {
  const states = buildLocations(LISTINGS, TODAY);
  const [, find] = buildGuides(LISTINGS, states);
  const html = renderGuidePage(find, TODAY);
  assert.ok(html.includes('href="/sales"'));
  assert.ok(html.includes('href="/garage-sales/"'));
  assert.ok(html.includes('href="/garage-sales/texas/"'));
});

test("guides index links to every guide", () => {
  const guides = buildGuides(LISTINGS, buildLocations(LISTINGS, TODAY));
  const html = renderGuidesIndex(guides, TODAY);
  for (const guide of guides) assert.ok(html.includes(`href="${guide.path}"`));
});

const priced = (id, description) => ({ ...listing(id, "2026-10-03"), description });

test("pricing stats come from what sellers wrote", () => {
  const stats = pricingStats([
    priced(1, "Most items $1, fill a bag for $5. Venmo accepted"),
    priced(2, "Clothes $1, furniture negotiable, everything must go"),
    priced(3, "Bikes $5 to $15, cash only"),
    priced(4, "Baseball cards and a cardigan, no prices listed"),
    priced(5, "Kids books 50 cents each"),
  ]);
  assert.equal(stats.listings, 5);
  assert.equal(stats.priced, 3);
  assert.equal(stats.topPrice, "1");
  assert.equal(stats.oneDollarShare, 67);
  assert.equal(stats.fillABag, 1);
  assert.equal(stats.haggling, 1);
  assert.equal(stats.mustGo, 1);
  assert.equal(stats.digital, 1, "cards and cardigans aren't payment methods");
});

test("pricing guide uses listing numbers and links to posting", () => {
  const withPrices = [...LISTINGS, priced(6, "Everything $1"), priced(7, "Tools $5, toys $1")];
  const guides = buildGuides(withPrices, buildLocations(withPrices, TODAY));
  const guide = guides.find((g) => g.slug === "how-to-price-garage-sale-items");
  const html = renderGuidePage(guide, TODAY);
  assert.equal(guide.path, "/guides/how-to-price-garage-sale-items/");
  assert.ok(html.includes("Of 7 sales listed on Find Garage and Yard Sale, 2 mention prices"));
  assert.ok(html.includes("$1 is the most common price"));
  assert.ok(html.includes("<table>") && html.includes("Furniture"));
  assert.ok(html.includes('href="/guides/how-to-post-a-garage-sale-online-free/"'));
});

test("not found page is noindexed and links back into the site", () => {
  const html = renderNotFoundPage();
  assert.ok(html.includes('<meta name="robots" content="noindex, follow">'));
  assert.ok(!html.includes('rel="canonical"'));
  for (const path of ["/sales", "/garage-sales/", "/guides/", "/"]) assert.ok(html.includes(`href="${path}"`));
});

const meta = (html) => ({
  title: html.match(/<title>([^<]*)<\/title>/)[1].replace(/&amp;/g, "&"),
  description: html.match(/<meta name="description" content="([^"]*)">/)[1].replace(/&amp;/g, "&"),
});

test("descriptions fit Bing and Google limits by dropping whole sentences", () => {
  assert.equal(fitDescription(["Short one.", "Another."]), "Short one. Another.");
  const long = fitDescription(["A".repeat(100) + ".", "B".repeat(80) + "."]);
  assert.equal(long, "A".repeat(100) + ".");
  const cut = fitDescription([`${"word ".repeat(40)}end.`]);
  assert.ok(cut.length <= 155 && cut.endsWith("\u2026") && !cut.includes("wor\u2026"));
  assert.equal(withBrand("Garage Sales in Texas"), "Garage Sales in Texas | Find Garage and Yard Sale");
  assert.equal(withBrand("Garage Sales in Lake In The Hills, IL"), "Garage Sales in Lake In The Hills, IL");
});

test("every generated page has a title and description search engines show in full", () => {
  const future = (id, date, locality, admin_area) => ({
    ...listing(id, date),
    status: "Active",
    location: { ...listing(id, date).location, locality, admin_area },
  });
  const withLongNames = [
    ...LISTINGS,
    future(10, "2026-12-05", "Lake In The Hills", "IL"),
    future(11, "2026-12-06", "Lake In The Hills", "IL"),
    listing(12, "2026-10-10"),
  ];
  withLongNames[withLongNames.length - 1].location = { ...withLongNames[0].location, locality: "Shelby Township", admin_area: "MI" };
  const states = buildLocations(withLongNames, TODAY);
  const pages = [renderDirectoryPage(states, TODAY)];
  for (const state of states) {
    pages.push(renderStatePage(state, TODAY));
    for (const city of state.cities) pages.push(renderCityPage(city, states, TODAY));
  }
  const guides = buildGuides(withLongNames, states);
  pages.push(renderGuidesIndex(guides, TODAY), ...guides.map((guide) => renderGuidePage(guide, TODAY)));
  assert.ok(pages.length >= 8);
  for (const html of pages) {
    const { title, description } = meta(html);
    assert.ok(title.length <= 60, `title too long (${title.length}): ${title}`);
    assert.ok(description.length >= 50 && description.length <= 160, `description is ${description.length}: ${description}`);
  }
});

test("pricing guide answers the pricing searches people make", () => {
  const states = buildLocations(LISTINGS, TODAY);
  const guide = buildGuides(LISTINGS, states, 2026).find((g) => g.slug === "how-to-price-garage-sale-items");
  const html = renderGuidePage(guide, TODAY);
  assert.equal(guide.title, "Garage Sale Pricing Guide 2026: How to Price Items");
  assert.equal(guide.path, "/guides/how-to-price-garage-sale-items/", "the address stays the same");
  assert.match(guide.description, /^A 2026 garage sale price list for \d+ common items/);
  for (const section of ['id="formula"', 'id="steps"', 'id="worth"', "tag sales", "Lamps", "Bikes", 'scope="rowgroup"']) {
    assert.ok(html.includes(section), `missing ${section}`);
  }
  assert.ok(guide.faq.length >= 7);
  assert.ok(html.includes("How much should I charge for clothes at a garage sale?"));
});

test("Facebook and online groups guide covers each place people look", () => {
  const states = buildLocations(LISTINGS, TODAY);
  const guides = buildGuides(LISTINGS, states);
  assert.equal(guides.length, 5);
  const guide = guides.find((g) => g.slug === "how-to-find-yard-sales-on-facebook");
  const html = renderGuidePage(guide, TODAY);
  assert.equal(guide.path, "/guides/how-to-find-yard-sales-on-facebook/");
  for (const place of ["Facebook groups", "Events", "Marketplace", "Nextdoor", "Craigslist", "garage &amp; moving sales"]) {
    assert.ok(html.includes(place), `missing ${place}`);
  }
  assert.ok(html.includes("50% of sale days were on a Saturday"), "uses real listing stats");
  assert.ok(html.includes('href="/sales"') && html.includes('href="/guides/how-to-post-a-garage-sale-online-free/"'));
  assert.ok(guide.faq.some((item) => item.question === "Does Facebook Marketplace show garage sales?"));
  // The guides index and the finding guide both link to it
  assert.ok(renderGuidesIndex(guides, TODAY).includes(`href="${guide.path}"`));
  const find = guides.find((g) => g.slug === "how-to-find-garage-sales-near-me");
  assert.equal(find.title, "How to Find Garage and Yard Sales Near You");
  assert.ok(renderGuidePage(find, TODAY).includes(`href="${guide.path}"`));
});

test("delete account page explains both ways to delete and what is kept", () => {
  const html = renderDeleteAccountPage();
  assert.match(html, /<meta property="og:url" content="https:\/\/findgarageandyardsale.com\/delete-account\/">/);
  assert.match(html, /noindex, follow/);
  assert.match(html, /Delete Account<\/strong>/);
  assert.match(html, /mailto:admin@findgarageandyardsale.com/);
  assert.match(html, /Sales you posted are not deleted automatically/);
  assert.match(html, /href="\/delete-account\/">Delete Account<\/a>/);
});
