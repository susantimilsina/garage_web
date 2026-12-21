import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import {
  PUBLISHED_PATHS,
  SITE_URL,
  buildLocations,
  renderCityPage,
  renderDeleteAccountPage,
  renderDirectoryPage,
  renderNotFoundPage,
  renderSitemap,
  renderStatePage,
} from "./seo-pages.mjs";
import { buildGuides, nationalStats, renderGuidePage, renderGuidesIndex } from "./guides.mjs";
import { POST_PATH, renderPostPage } from "./post-page.mjs";
import { buildSalePages, isCityPermit, renderSalePage } from "./sale-pages.mjs";
import { prerenderPages } from "./prerender.mjs";
import { pingIndexNow, sitemapUrls } from "./indexnow.mjs";

const API_URL = process.env.SEO_API_URL || "https://api.findgarageandyardsale.com/api/v1/garage/yard/sales/";
const PER_PAGE = 100;
// A failed build keeps the current site live, which beats publishing pages from partial data
const MIN_EXPECTED_LISTINGS = 100;
const CORE_PATHS = ["/", "/sales", "/privacy-policy", "/terms-and-conditions"];

const fetchListings = async () => {
  const listings = [];
  let page = 1;
  let totalPages = 1;
  while (page <= totalPages) {
    const response = await fetch(`${API_URL}?page=${page}&per_page=${PER_PAGE}`);
    if (!response.ok) throw new Error(`Listings API returned ${response.status} on page ${page}`);
    const json = await response.json();
    listings.push(...json.data);
    totalPages = json.pagination?.total_pages ?? 1;
    page += 1;
  }
  return listings;
};

// Location pages in the live sitemap stay published, so their addresses don't break.
// If the sitemap can't be read, the build still works with the pages that qualify today.
const publishedLocationPaths = async () => {
  try {
    const response = await fetch(`${SITE_URL}/sitemap.xml`, { signal: AbortSignal.timeout(15000) });
    if (!response.ok) throw new Error(`status ${response.status}`);
    return sitemapUrls(await response.text())
      .map((url) => url.slice(SITE_URL.length))
      .filter((path) => path.startsWith("/garage-sales/"));
  } catch (error) {
    console.log(`Live sitemap not read (${error.message}), so only today's qualifying pages are kept`);
    return [];
  }
};

const writePage = async (outDir, path, html) => {
  const file = join(outDir, path, "index.html");
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, html);
};

// Built by `vite build --ssr`, see package.json
const SERVER_ENTRY = "node_modules/.prerender/entry-server.js";

const writeAppPages = async (outDir) => {
  const { renderPage, fetchFirstSales } = await import(pathToFileURL(resolve(SERVER_ENTRY)));
  const template = await readFile(join(outDir, "index.html"), "utf8");
  const files = prerenderPages(template, { renderPage, initialSales: await fetchFirstSales() });
  for (const [file, html] of Object.entries(files)) await writeFile(join(outDir, file), html);
};

const main = async () => {
  const outDir = process.argv[2] || "dist";
  const today = new Date().toISOString().slice(0, 10);
  const listings = await fetchListings();
  if (listings.length < MIN_EXPECTED_LISTINGS) {
    throw new Error(`Expected at least ${MIN_EXPECTED_LISTINGS} listings but got ${listings.length}`);
  }

  // Amplify redirects extensionless files, but Apple needs this one served directly.
  // A rewrite rule points the original path at this copy.
  const appleFile = join(outDir, ".well-known/apple-app-site-association");
  await copyFile(appleFile, `${appleFile}.json`);

  const keepPaths = new Set([...PUBLISHED_PATHS, ...(await publishedLocationPaths())]);
  const states = buildLocations(listings, today, keepPaths);
  const paths = ["/garage-sales/"];
  await writePage(outDir, "/garage-sales/", renderDirectoryPage(states, today));
  for (const state of states) {
    await writePage(outDir, state.path, renderStatePage(state, today));
    paths.push(state.path);
    for (const city of state.cities) {
      await writePage(outDir, city.path, renderCityPage(city, states, today));
      paths.push(city.path);
    }
  }

  // Upcoming sales go in the sitemap; recently ended ones get a noindex page only
  const salePages = buildSalePages(listings, today, new Set(paths));
  for (const page of salePages) {
    await writePage(outDir, page.path, renderSalePage(page, salePages, today));
  }
  const upcomingSalePaths = salePages
    .filter((page) => page.upcoming && !isCityPermit(page.listing))
    .map((page) => page.path);

  await writeAppPages(outDir);

  const guides = buildGuides(listings, states);
  await writePage(outDir, "/guides/", renderGuidesIndex(guides, today));
  paths.push("/guides/");
  for (const guide of guides) {
    await writePage(outDir, guide.path, renderGuidePage(guide, today));
    paths.push(guide.path);
  }
  await writeFile(join(outDir, "404.html"), renderNotFoundPage());
  // Linked from the Play Store data safety form; noindex and kept out of the sitemap
  await writePage(outDir, "/delete-account/", renderDeleteAccountPage());
  // Landing page for ads and social posts; noindex and kept out of the sitemap
  await writePage(outDir, POST_PATH, renderPostPage(nationalStats(listings)));
  const sitemapXml = renderSitemap([...CORE_PATHS, ...paths, ...upcomingSalePaths]);
  await writeFile(join(outDir, "sitemap.xml"), sitemapXml);

  const cityCount = states.reduce((sum, state) => sum + state.cities.length, 0);
  console.log(
    `SEO pages: ${listings.length} listings, ${states.length} states, ${cityCount} cities, ${guides.length} guides, ` +
      `${upcomingSalePaths.length} upcoming sale pages, ${salePages.length - upcomingSalePaths.length} ended sale pages`
  );

  // Amplify sets AWS_BRANCH, so local builds and other branches never ping
  await pingIndexNow({ branch: process.env.AWS_BRANCH, sitemapXml });
};

main().catch((error) => {
  console.error(`SEO page generation failed: ${error.message}`);
  process.exit(1);
});
