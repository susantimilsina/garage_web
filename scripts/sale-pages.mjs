// Builds a static page for each upcoming sale, so search engines and AI tools can read
// its date, time, address and details without running JavaScript.

import {
  APP_STORE_URL,
  ICONS,
  PLAY_STORE_URL,
  US_STATES,
  absolute,
  breadcrumbSchema,
  escapeHtml,
  eventSchema,
  fitDescription,
  formatDate,
  formatTime,
  isUpcoming,
  layout,
  listLocation,
  saleDates,
  saleImage,
  salePath,
  slugify,
  streetAddress,
  upcomingHtml,
  withBrand,
} from "./seo-pages.mjs";

// A sale that just ended keeps a short "this sale is over" page, so links shared
// last weekend still lead somewhere useful. Older ones return the site's 404 page.
export const ENDED_PAGE_DAYS = 90;
const MAX_PHOTOS = 6;
const MORE_SALES_SHOWN = 6;

const addDays = (isoDate, days) => {
  const date = new Date(`${isoDate}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
};

const placeOf = (listing, locationPaths) => {
  const place = listLocation(listing);
  if (!place) return null;
  const stateName = US_STATES[place.stateCode];
  const statePath = `/garage-sales/${slugify(stateName)}/`;
  return {
    ...place,
    stateName,
    // Links go only to location pages that exist today
    statePath: locationPaths.has(statePath) ? statePath : "/garage-sales/",
    cityPath: place.city && locationPaths.has(`${statePath}${slugify(place.city)}/`) ? `${statePath}${slugify(place.city)}/` : null,
    label: place.city ? `${place.city}, ${place.stateCode}` : stateName,
  };
};

const slotText = (slot) => {
  const start = formatTime(slot.start_time);
  const end = formatTime(slot.end_time);
  return `${formatDate(slot.date.slice(0, 10))}${start && end ? `, ${start} to ${end}` : ""}`;
};

const upcomingSlots = (listing, today) =>
  (listing.available_time_slots || [])
    .filter((slot) => /^\d{4}-\d{2}-\d{2}/.test(slot.date || "") && slot.date.slice(0, 10) >= today)
    .sort((a, b) => a.date.localeCompare(b.date));

const photos = (listing) =>
  (listing.images || [])
    .map((image) => image?.file || image?.thumbnail)
    .filter((url) => /^https:\/\//.test(url || ""))
    .slice(0, MAX_PHOTOS);

const saleKind = (listing) => `${(listing.type || "Garage").trim()} sale`;

// Sales imported from city permit records: tagged, and kept out of search results and the sitemap
// (the address, date and items come from the city, so the page has little of its own to offer)
export const isCityPermit = (listing) => listing?.source === "city_permit";

const directionsUrl = (listing, address) => {
  const lat = Number(listing.location?.latitude);
  const lon = Number(listing.location?.longitude);
  const query = lat && lon ? `${lat},${lon}` : address;
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(query)}`;
};

// Names the button after the page it really opens
const areaButton = (place) => {
  if (place.cityPath) return `<a class="btn" href="${place.cityPath}">All sales in ${escapeHtml(place.city)}</a>`;
  if (place.statePath !== "/garage-sales/") return `<a class="btn" href="${place.statePath}">All sales in ${escapeHtml(place.stateName)}</a>`;
  return `<a class="btn" href="/garage-sales/">Browse by location</a>`;
};

const crumbsFor = (listing, place) => [
  { name: "Home", path: "/" },
  { name: "Garage Sales", path: "/garage-sales/" },
  ...(place.statePath !== "/garage-sales/" ? [{ name: place.stateName, path: place.statePath }] : []),
  ...(place.cityPath ? [{ name: place.city, path: place.cityPath }] : []),
  { name: listing.title || saleKind(listing), path: salePath(listing) },
];

// Picks which sales get a page: upcoming ones (indexed) and recently ended ones (not indexed)
export const buildSalePages = (listings, today, locationPaths = new Set()) => {
  const endedSince = addDays(today, -ENDED_PAGE_DAYS);
  const pages = [];
  listings.forEach((listing) => {
    const place = placeOf(listing, locationPaths);
    const dates = saleDates(listing);
    if (!place || !dates.length || listing.id == null) return;
    const path = salePath(listing);
    if (isUpcoming(listing, today)) pages.push({ listing, place, path, upcoming: true });
    else if (dates.at(-1) >= endedSince) pages.push({ listing, place, path, upcoming: false });
  });
  return pages;
};

const moreSales = (page, pages, today) => {
  const others = pages.filter((other) => other.upcoming && other.listing.id !== page.listing.id);
  const sameCity = others.filter((other) => page.place.cityPath && other.place.cityPath === page.place.cityPath);
  const sameState = others.filter((other) => other.place.stateCode === page.place.stateCode && !sameCity.includes(other));
  return [...sameCity, ...sameState]
    .map((other) => other.listing)
    .sort((a, b) => saleDates(a).find((d) => d >= today).localeCompare(saleDates(b).find((d) => d >= today)))
    .slice(0, MORE_SALES_SHOWN);
};

const appButtons = `<a class="btn" href="${escapeHtml(APP_STORE_URL)}">Get it on iPhone</a><a class="btn" href="${escapeHtml(PLAY_STORE_URL)}">Get it on Android</a>`;

// Nextdoor's open Share Plugin: a plain link, no script or API key.
// https://developer.nextdoor.com/reference/share-plugin
export const nextdoorShareUrl = (text, url) =>
  // encodeURIComponent, not URLSearchParams: spaces must be %20, which Nextdoor's examples use
  `https://nextdoor.com/sharekit/?source=findgarageandyardsale&body=${encodeURIComponent(`${text} ${url}`.slice(0, 1500))}`;

const renderUpcoming = (page, pages, today) => {
  const { listing, place } = page;
  const title = listing.title || saleKind(listing);
  const slots = upcomingSlots(listing, today);
  const street = streetAddress(listing);
  const zip = (listing.location?.zip_code || "").trim();
  const address = [street, place.city ? `${place.city}, ${place.stateCode}${zip ? ` ${zip}` : ""}` : place.stateName]
    .filter(Boolean)
    .join(", ");
  const firstSlot = slots[0] ? slotText(slots[0]) : formatDate(saleDates(listing).find((d) => d >= today));
  const answer = `${saleKind(listing)} in ${place.label} on ${firstSlot}${street ? `, at ${street}` : ""}.${
    slots.length > 1 ? ` It runs on ${slots.length} days.` : ""
  } Browsing is free.`;
  const categories = (listing.category || []).map((c) => c?.name).filter(Boolean);
  const description = (listing.description || "").trim();
  const gallery = photos(listing);
  const more = moreSales(page, pages, today);
  const crumbs = crumbsFor(listing, place);

  const body = `<h1>${escapeHtml(title)}</h1>
<p class="answer">${escapeHtml(answer)}</p>
</div>
${gallery.length ? `<div class="gallery">${gallery
    .map((url, i) => `<img src="${escapeHtml(url)}" alt="${escapeHtml(`${title}, photo ${i + 1}`)}" width="640" height="480"${i ? ' loading="lazy"' : ""} decoding="async">`)
    .join("")}</div>` : ""}
<section><h2>Sale details</h2><div class="card facts">
<p class="line line-red">${ICONS.calendar}<span><span class="label">When</span>${slots.map((slot) => escapeHtml(slotText(slot))).join("<br>")}</span></p>
<p class="line line-green">${ICONS.pin}<span><span class="label">Where</span>${escapeHtml(address)}</span></p>
<p class="line"><span><span class="label">Type</span>${escapeHtml(saleKind(listing))}${isCityPermit(listing) ? ' <span class="tag">City permit</span>' : ""}</span></p>
${categories.length ? `<p class="line"><span><span class="label">What's for sale</span>${escapeHtml(categories.join(", "))}</span></p>` : ""}
</div>
<p class="cta-row"><a class="btn" href="${escapeHtml(directionsUrl(listing, address))}" rel="nofollow">Get directions</a> <a class="btn" href="/sale/${encodeURIComponent(listing.id)}">View on the map</a></p>
<p class="share-row">Tell your neighbors: <a class="btn btn-outline" href="${escapeHtml(nextdoorShareUrl(`${saleKind(listing)} in ${place.label} on ${firstSlot}.`, absolute(salePath(listing))))}" target="_blank" rel="noopener nofollow">Share to Nextdoor</a></p></section>
${description ? `<section><h2>About this sale</h2><p class="card desc">${escapeHtml(description)}</p></section>` : ""}
${more.length ? `<section><h2>More upcoming sales near ${escapeHtml(place.label)}</h2>
${upcomingHtml({ upcoming: more }, today)}
<p class="cta-row">${areaButton(place)}</p></section>` : ""}
<section class="band"><h2>Never miss a sale nearby</h2>
<p>Get the free Find Garage and Yard Sale app to see sales on a map, get directions and post your own sale for free.</p>
${appButtons}</section>`;

  const descriptionMeta = fitDescription([
    `${saleKind(listing)} in ${place.label} on ${firstSlot}.`,
    categories.length ? `Find ${categories.slice(0, 3).join(", ")}.` : "",
    "See the address, photos and directions.",
  ].filter(Boolean));
  const event = eventSchema(listing, place.stateCode);
  const image = saleImage(listing, { full: true });
  return layout({
    title: withBrand(`${title}, ${place.label}`),
    description: descriptionMeta,
    ...(isCityPermit(listing) ? { robots: "noindex, follow" } : {}),
    path: salePath(listing),
    crumbs,
    body,
    image,
    schemas: [
      breadcrumbSchema(crumbs),
      {
        "@context": "https://schema.org",
        ...event,
        ...(description ? { description: description.slice(0, 500) } : {}),
        isAccessibleForFree: true,
      },
    ],
  });
};

// No street address on an ended sale, matching how location pages treat past sales
const renderEnded = (page, pages, today) => {
  const { listing, place } = page;
  const title = listing.title || saleKind(listing);
  const crumbs = crumbsFor(listing, place);
  const more = moreSales(page, pages, today);
  const body = `<h1>${escapeHtml(title)}</h1>
<p class="answer ended">This ${escapeHtml(saleKind(listing).toLowerCase())} in ${escapeHtml(place.label)} is over or no longer available.${
    more.length ? " Here are upcoming sales nearby." : ""
  }</p>
</div>
${more.length ? `<section><h2>Upcoming sales near ${escapeHtml(place.label)}</h2>
${upcomingHtml({ upcoming: more }, today)}</section>` : ""}
<p class="cta-row">${areaButton(place)} <a class="btn" href="/sales">Browse all sales</a></p>`;
  return layout({
    title: withBrand(`${title} (ended)`),
    description: `This sale in ${place.label} is over. See upcoming garage and yard sales nearby.`,
    path: salePath(listing),
    robots: "noindex, follow",
    crumbs,
    body,
    schemas: [],
  });
};

export const renderSalePage = (page, pages, today) =>
  page.upcoming ? renderUpcoming(page, pages, today) : renderEnded(page, pages, today);
