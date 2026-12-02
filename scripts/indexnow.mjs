// IndexNow tells Bing (and Yandex, Seznam, Naver) which pages changed, so they don't
// have to wait for their next crawl. Google doesn't use it and relies on the sitemap.
// The key is public by design: engines check it against public/<key>.txt.
import { SITE_URL } from "./seo-pages.mjs";

export const INDEXNOW_KEY = "12003bf7a9f6959b5dc39ca7f5d4f751";
const ENDPOINT = "https://api.indexnow.org/indexnow";
const TIMEOUT_MS = 15000;

export const sitemapUrls = (xml) => [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);

// Every page in the new sitemap (their listings change daily), plus pages that
// dropped out since the live sitemap, so engines recheck them and drop them
export const urlsToSubmit = (nextUrls, liveUrls) => {
  const next = new Set(nextUrls);
  const removed = liveUrls.filter((url) => !next.has(url));
  return [...next, ...removed].filter((url) => url.startsWith(`${SITE_URL}/`));
};

const fetchText = async (fetchImpl, url, options = {}) => {
  const response = await fetchImpl(url, { ...options, signal: AbortSignal.timeout(TIMEOUT_MS) });
  return { status: response.status, text: response.ok ? await response.text() : "" };
};

// Runs during the production build only. It never throws: a failed ping must not fail the build.
export const pingIndexNow = async ({ branch, sitemapXml, fetchImpl = fetch, log = console.log }) => {
  if (branch !== "main") return "skipped";
  try {
    // The site is still the previous deploy at this point. Until the key file is live
    // (the first deploy after adding it), engines can't verify the key, so wait a day.
    const keyFile = await fetchText(fetchImpl, `${SITE_URL}/${INDEXNOW_KEY}.txt`);
    if (keyFile.text.trim() !== INDEXNOW_KEY) {
      log("IndexNow: skipped, key file isn't live yet");
      return "skipped";
    }

    const live = await fetchText(fetchImpl, `${SITE_URL}/sitemap.xml`).catch(() => ({ text: "" }));
    const urlList = urlsToSubmit(sitemapUrls(sitemapXml), sitemapUrls(live.text));
    const response = await fetchImpl(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({
        host: new URL(SITE_URL).host,
        key: INDEXNOW_KEY,
        keyLocation: `${SITE_URL}/${INDEXNOW_KEY}.txt`,
        urlList,
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    log(`IndexNow: submitted ${urlList.length} URLs, response ${response.status}`);
    return response.ok ? "submitted" : "failed";
  } catch (error) {
    log(`IndexNow: failed, ${error.message}`);
    return "failed";
  }
};
