import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { INDEXNOW_KEY, pingIndexNow, sitemapUrls, urlsToSubmit } from "./indexnow.mjs";
import { renderSitemap } from "./seo-pages.mjs";

const SITE = "https://findgarageandyardsale.com";
const nextXml = renderSitemap(["/", "/garage-sales/", "/garage-sales/texas/"]);
const liveXml = renderSitemap(["/", "/garage-sales/", "/garage-sales/ohio/"]);

// A stand-in for fetch that records requests and answers by URL
const fakeFetch = (routes) => {
  const calls = [];
  const impl = async (url, options = {}) => {
    calls.push({ url, options });
    const route = routes[url];
    if (route instanceof Error) throw route;
    const { status = 200, body = "" } = route ?? { status: 404 };
    return { status, ok: status >= 200 && status < 300, text: async () => body };
  };
  return { impl, calls };
};

const liveRoutes = (extra = {}) => ({
  [`${SITE}/${INDEXNOW_KEY}.txt`]: { body: INDEXNOW_KEY },
  [`${SITE}/sitemap.xml`]: { body: liveXml },
  "https://api.indexnow.org/indexnow": { status: 202 },
  ...extra,
});

test("key file in public matches the key", async () => {
  assert.equal(await readFile(new URL(`../public/${INDEXNOW_KEY}.txt`, import.meta.url), "utf8"), INDEXNOW_KEY);
});

test("submits new sitemap pages plus pages that dropped out", () => {
  assert.deepEqual(urlsToSubmit(sitemapUrls(nextXml), sitemapUrls(liveXml)), [
    `${SITE}/`,
    `${SITE}/garage-sales/`,
    `${SITE}/garage-sales/texas/`,
    `${SITE}/garage-sales/ohio/`,
  ]);
  assert.deepEqual(urlsToSubmit(["https://example.com/x"], []), [], "other hosts are never submitted");
});

test("sends the IndexNow payload on the main branch", async () => {
  const { impl, calls } = fakeFetch(liveRoutes());
  const logs = [];
  assert.equal(await pingIndexNow({ branch: "main", sitemapXml: nextXml, fetchImpl: impl, log: (l) => logs.push(l) }), "submitted");
  const post = calls.find((call) => call.options.method === "POST");
  const body = JSON.parse(post.options.body);
  assert.equal(body.host, "findgarageandyardsale.com");
  assert.equal(body.key, INDEXNOW_KEY);
  assert.equal(body.keyLocation, `${SITE}/${INDEXNOW_KEY}.txt`);
  assert.equal(body.urlList.length, 4);
  assert.match(logs.at(-1), /submitted 4 URLs, response 202/);
});

test("does nothing outside the main branch", async () => {
  const { impl, calls } = fakeFetch(liveRoutes());
  assert.equal(await pingIndexNow({ branch: undefined, sitemapXml: nextXml, fetchImpl: impl, log: () => {} }), "skipped");
  assert.equal(await pingIndexNow({ branch: "feat/x", sitemapXml: nextXml, fetchImpl: impl, log: () => {} }), "skipped");
  assert.equal(calls.length, 0);
});

test("waits until the key file is live", async () => {
  // Before the first deploy, the not-found page answers instead of the key
  const { impl, calls } = fakeFetch(liveRoutes({ [`${SITE}/${INDEXNOW_KEY}.txt`]: { status: 404, body: "<html>" } }));
  assert.equal(await pingIndexNow({ branch: "main", sitemapXml: nextXml, fetchImpl: impl, log: () => {} }), "skipped");
  assert.ok(!calls.some((call) => call.options.method === "POST"));
});

test("never throws, so a failed ping can't fail the build", async () => {
  const down = fakeFetch(liveRoutes({ "https://api.indexnow.org/indexnow": new Error("network down") }));
  assert.equal(await pingIndexNow({ branch: "main", sitemapXml: nextXml, fetchImpl: down.impl, log: () => {} }), "failed");
  const refused = fakeFetch(liveRoutes({ "https://api.indexnow.org/indexnow": { status: 403 } }));
  assert.equal(await pingIndexNow({ branch: "main", sitemapXml: nextXml, fetchImpl: refused.impl, log: () => {} }), "failed");
  // A missing live sitemap still submits the new pages
  const noSitemap = fakeFetch(liveRoutes({ [`${SITE}/sitemap.xml`]: new Error("timeout") }));
  assert.equal(await pingIndexNow({ branch: "main", sitemapXml: nextXml, fetchImpl: noSitemap.impl, log: () => {} }), "submitted");
});
