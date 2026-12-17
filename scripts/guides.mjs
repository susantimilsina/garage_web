// How-to guides built with the location pages. Steps match the current app and
// website, and the numbers come from real listings at build time.

import {
  APP_STORE_URL,
  PLAY_STORE_URL,
  absolute,
  breadcrumbSchema,
  escapeHtml,
  faqHtml,
  faqSchema,
  heroHtml,
  layout,
  saleDates,
  withBrand,
} from "./seo-pages.mjs";

export const GUIDES_PUBLISHED = "2026-11-06";
const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June", "July",
  "August", "September", "October", "November", "December",
];

const percent = (part, whole) => Math.round((part / whole) * 100);

const listText = (items) =>
  items.length < 3 ? items.join(" and ") : `${items.slice(0, -1).join(", ")}, and ${items.at(-1)}`;

const ranked = (counts) => [...counts.entries()].sort((a, b) => b[1] - a[1]);

const tally = (values) => {
  const counts = new Map();
  values.forEach((value) => counts.set(value, (counts.get(value) || 0) + 1));
  return counts;
};

const hourLabel = (hour) => `${hour % 12 || 12} ${hour < 12 ? "AM" : "PM"}`;

export const nationalStats = (listings) => {
  const slots = listings.flatMap((listing) => listing.available_time_slots || []);
  const dates = listings.flatMap(saleDates);
  const days = ranked(tally(dates.map((date) => DAY_NAMES[new Date(`${date}T00:00:00Z`).getUTCDay()])));
  const months = ranked(tally(dates.map((date) => MONTH_NAMES[Number(date.slice(5, 7)) - 1])));
  const startHours = ranked(
    tally(slots.map((slot) => Number(/^(\d{1,2}):/.exec(slot.start_time || "")?.[1])).filter(Number.isFinite))
  );
  const totalStarts = startHours.reduce((sum, [, count]) => sum + count, 0);
  const multiDay = listings.filter((listing) => saleDates(listing).length > 1).length;
  return {
    listings: listings.length,
    saleDays: dates.length,
    days: days.map(([day, count]) => ({ day, share: percent(count, dates.length) })),
    busiestMonths: months.slice(0, 3).map(([month]) => month),
    topStartHours: startHours.slice(0, 2).map(([hour]) => hourLabel(hour)),
    earlyStartShare: percent(
      startHours.filter(([hour]) => hour <= 9).reduce((sum, [, count]) => sum + count, 0),
      totalStarts || 1
    ),
    multiDayShare: percent(multiDay, listings.length || 1),
  };
};

const listingText = (listing) => `${listing.title || ""} ${listing.description || ""}`.toLowerCase();

// What sellers wrote about prices and payment in their own listings
export const pricingStats = (listings) => {
  const texts = listings.map(listingText);
  const count = (pattern) => texts.filter((text) => pattern.test(text)).length;
  const priced = texts.filter((text) => /\$\s?\d/.test(text));
  // Each listing counts once per dollar amount it mentions
  const amounts = tally(priced.flatMap((text) => [...new Set([...text.matchAll(/\$\s?(\d+)(?!\d|[.,]\d)/g)].map((m) => m[1]))]));
  return {
    topPrice: ranked(amounts)[0]?.[0] ?? "1",
    listings: listings.length,
    priced: priced.length,
    // $1 on its own, or prices in cents, such as "50¢" or "50 cents"
    oneDollarShare: percent(priced.filter((text) => /\$\s?(0|1)(?!\d|,\d)|\d+\s?(¢|cents)/.test(text)).length, priced.length || 1),
    fillABag: count(/fill[\s-]+(a|your|the)?[\s-]*(grocery |walmart |plastic )?bag/),
    haggling: count(/\bobo\b|negotiable|make an offer|best offer|make me an offer/),
    mustGo: count(/everything must go|priced to sell|must go/),
    digital: count(/venmo|zelle|cash ?app|paypal|apple pay|credit cards?|debit cards?|tap to pay|accept(s|ing)? cards?|cards? accepted/),
  };
};

// Typical starting prices for items in good, used condition, grouped by category
export const PRICE_TABLE = [
  ["Clothing and accessories", [
    ["Adult clothing", "$1 to $5", "More for coats, boots, and brand names with tags"],
    ["Kids' clothing", "50¢ to $3", "Bundle by size to sell faster"],
    ["Shoes", "$2 to $10", "Clean them first. Barely worn name brands go higher"],
    ["Purses and bags", "$2 to $10", "Designer bags are worth checking sold prices online"],
    ["Costume jewelry", "$1 to $5", "Fine jewelry is worth getting appraised first"],
  ]],
  ["Books, movies, and games", [
    ["Paperback books", "25¢ to $1", "Hardcovers $1 to $3"],
    ["DVDs, CDs, and video games", "$1 to $3", "Recent video games $5 to $15"],
    ["Board games and puzzles", "$1 to $5", "Tape the box shut and note if all pieces are there"],
  ]],
  ["Kids and baby", [
    ["Toys", "50¢ to $5", "Complete sets in the box sell for more"],
    ["Strollers and high chairs", "$10 to $40", "Check for recalls before you sell"],
    ["Baby clothes", "25¢ to $2", "Sell by the bag or bundle by size"],
  ]],
  ["Home and decor", [
    ["Kitchenware and dishes", "$1 to $5", "Sell matching sets together"],
    ["Small appliances", "$5 to $20", "Plug them in so buyers can see they work"],
    ["Lamps", "$3 to $15", "Include a working bulb"],
    ["Picture frames and wall decor", "$1 to $10", "Group small frames in a box at one price"],
    ["Bedding, towels, and linens", "$1 to $5", "Wash and fold them. Sets sell better"],
    ["Holiday decorations", "50¢ to $5", "Sell them in the weeks before the holiday"],
    ["Furniture", "$10 to $100 or more", "Around 20% to 30% of retail for good condition"],
  ]],
  ["Electronics", [
    ["TVs and monitors", "$15 to $75", "Have a power outlet nearby to show they work"],
    ["Phones, tablets, and laptops", "Check sold prices online", "Wipe your data and reset to factory settings first"],
  ]],
  ["Outdoor, sports, and tools", [
    ["Tools", "$2 to $20", "Power tools sell well, so price them higher"],
    ["Bikes", "$10 to $50", "Pump the tires up. Kids' bikes sell fastest"],
    ["Sports and exercise equipment", "$5 to $50", "Heavy items sell better with a firm price"],
    ["Lawn and garden tools", "$2 to $15", "Gas mowers and trimmers that start can go higher"],
  ]],
];

const priceRows = () =>
  PRICE_TABLE.map(
    ([group, rows]) =>
      `<tr><th scope="rowgroup" colspan="3">${escapeHtml(group)}</th></tr>${rows
        .map(([item, price, tip]) => `<tr><td>${escapeHtml(item)}</td><td>${escapeHtml(price)}</td><td>${escapeHtml(tip)}</td></tr>`)
        .join("")}`
  ).join("");

const statsSentence = (stats) => {
  const [first, second, third] = stats.days;
  return `In ${stats.listings} sales listed on Find Garage and Yard Sale, ${first.share}% of sale days were on a ${first.day}, ${second.share}% on a ${second.day}, and ${third.share}% on a ${third.day}.`;
};

const articleSchema = (guide, today) => ({
  "@context": "https://schema.org",
  "@type": "Article",
  headline: guide.title,
  description: guide.description,
  url: absolute(guide.path),
  datePublished: GUIDES_PUBLISHED,
  dateModified: today,
  image: [absolute("/logo-share.png")],
  author: { "@type": "Organization", name: "Find Garage and Yard Sale", url: absolute("/") },
  publisher: {
    "@type": "Organization",
    name: "Find Garage and Yard Sale",
    logo: { "@type": "ImageObject", url: absolute("/logo.png") },
  },
});

const appButtons = `<p><a class="btn" href="${escapeHtml(APP_STORE_URL)}">Get it on iPhone</a> <a class="btn" href="${escapeHtml(PLAY_STORE_URL)}">Get it on Android</a></p>`;

const topStateLinks = (states, limit = 8) =>
  [...states]
    .sort((a, b) => b.summary.total - a.summary.total)
    .slice(0, limit)
    .map((state) => `<a href="${state.path}">${escapeHtml(state.name)}</a>`)
    .join("");

const postGuide = (stats) => ({
  slug: "how-to-post-a-garage-sale-online-free",
  title: "How to Post a Garage Sale Online for Free",
  description:
    "Post your garage sale free in the Find Garage and Yard Sale app. Add the address, dates, times and up to 4 photos, and buyers find it in the app and online.",
  answer:
    "Download the free Find Garage and Yard Sale app, create an account, open My Sales, and add your sale's title, description, address, dates, times, and up to 4 photos. Posting is free, and buyers can find your sale in the app and on the website.",
  body: () => `<div class="prose">
<nav class="toc" aria-label="On this page"><strong>On this page</strong><ul>
<li><a href="#steps">Step by step</a></li><li><a href="#timing">When to hold your sale</a></li><li><a href="#tips">Tips for a listing that gets visitors</a></li></ul></nav>
<h2 id="steps">Step by step</h2>
<ol>
<li><strong>Get the app.</strong> Find Garage and Yard Sale is free on iPhone and Android.</li>
<li><strong>Create an account</strong> with your email and a password.</li>
<li><strong>Open My Sales</strong> and start a new sale.</li>
<li><strong>Choose the sale type</strong>, garage or yard.</li>
<li><strong>Add a title and a short description.</strong> Say what you're selling and anything buyers should know.</li>
<li><strong>Pick categories</strong> such as clothes, books, or furniture, so buyers searching for those items find you.</li>
<li><strong>Enter the address</strong>: street, apartment or suite if you have one, city, state, and ZIP code.</li>
<li><strong>Set the dates and times.</strong> You can add up to 7 sale dates, each with its own start and end time.</li>
<li><strong>Add photos.</strong> You can upload up to 4 images.</li>
<li><strong>Submit your sale.</strong> It's free, and buyers can then find it in the app and on <a href="/sales">Find Sales</a>.</li>
</ol>
${appButtons}
<p>You can't post a sale from the website yet, so use the app for this part. Once your sale is live, you can share its link from the app.</p>
<h2 id="timing">When to hold your sale</h2>
<p>${escapeHtml(statsSentence(stats))} The most common start times are ${stats.topStartHours.join(" and ")}, and ${stats.earlyStartShare}% of sales start at 9 AM or earlier.</p>
<p>The busiest months for listings have been ${listText(stats.busiestMonths)}. ${stats.multiDayShare}% of sales run over more than one day, which gives more people a chance to stop by.</p>
<h2 id="tips">Tips for a listing that gets visitors</h2>
<ul>
<li><strong>Lead with your best items.</strong> A title like "Multi-family sale: furniture, tools, kids' clothes" tells buyers more than "Garage sale".</li>
<li><strong>Use clear photos</strong> of your bigger or more unusual items.</li>
<li><strong>Double-check the address and times</strong>, so buyers arrive at the right place when you're open.</li>
<li><strong>Check local rules.</strong> Some cities and homeowners' associations require a permit or limit signs, so check with yours before the day.</li>
<li><strong>Post a few days early</strong>, so buyers planning their weekend can find you.</li>
</ul>
</div>`,
  faq: [
    {
      question: "Is it free to post a garage sale on Find Garage and Yard Sale?",
      answer: "Yes. Posting a sale and browsing sales are both free.",
    },
    {
      question: "Can I post my sale from the website?",
      answer: "Not yet. Posting is in the Find Garage and Yard Sale app for iPhone and Android.",
    },
    {
      question: "How many photos and dates can I add?",
      answer: "You can add up to 4 photos and up to 7 sale dates, each with its own start and end time.",
    },
    {
      question: "What's the best day for a garage sale?",
      answer: `${statsSentence(stats)} Most sales start at ${stats.topStartHours.join(" or ")}.`,
    },
  ],
});

const socialGuide = (stats) => ({
  slug: "how-to-find-yard-sales-on-facebook",
  title: "How to Find Yard Sales on Facebook and Online Groups",
  description:
    "Find local yard sales in Facebook groups, Events and Marketplace, on Nextdoor and Craigslist, or see them all on one map with dates in a free app.",
  answer:
    "Search Facebook for \"yard sale\" or \"garage sale\" plus your town and join the local groups, then check Facebook Events, Marketplace, Nextdoor, and Craigslist's garage sale section. To see upcoming sales on one map with dates and times, use a garage sale app such as Find Garage and Yard Sale.",
  body: () => `<div class="prose">
<nav class="toc" aria-label="On this page"><strong>On this page</strong><ul>
<li><a href="#groups">Facebook groups</a></li><li><a href="#events">Facebook Events and Marketplace</a></li><li><a href="#other">Nextdoor, Craigslist, and other sites</a></li><li><a href="#limits">Where online groups fall short</a></li><li><a href="#app">See every sale on one map</a></li><li><a href="#tips">Tips for planning your route</a></li></ul></nav>
<h2 id="groups">Facebook groups</h2>
<p>Most towns have at least one Facebook group where people post yard sales, garage sales, and estate sales. Many are buy, sell, and trade groups that include sales alongside single items.</p>
<ol>
<li><strong>Search Facebook</strong> for "yard sale", "garage sale", or "buy sell trade" plus your town or county, for example "Austin yard sales".</li>
<li><strong>Filter the results to Groups</strong> and pick the ones with the most members and recent posts.</li>
<li><strong>Join and read the rules.</strong> Many groups ask a few questions before letting you in, and some only allow sale posts on certain days.</li>
<li><strong>Turn on notifications</strong> for the groups you like, so new posts reach you instead of getting buried.</li>
<li><strong>Search inside the group</strong> for "this weekend", "Saturday", or a date to find the newest sale posts.</li>
</ol>
<h2 id="events">Facebook Events and Marketplace</h2>
<ul>
<li><strong>Events:</strong> search "yard sale" or "garage sale" and filter by Events and location. Neighborhood-wide, church, and citywide sales are often posted as events with a date and address.</li>
<li><strong>Marketplace:</strong> it's built for single items, but some sellers post their whole sale. Search "garage sale" or "yard sale" and set your location and distance.</li>
</ul>
<h2 id="other">Nextdoor, Craigslist, and other sites</h2>
<ul>
<li><strong>Nextdoor:</strong> neighbors post sales in the For Sale and Free section and in the main feed. It's good for very local sales, but you only see your own area and the ones nearby.</li>
<li><strong>Craigslist:</strong> open your city's site, go to the for sale section, and pick "garage &amp; moving sales". Posts are listed by date.</li>
<li><strong>Local newspapers and community boards:</strong> some still run garage sale listings, especially for estate sales.</li>
<li><strong>Garage sale apps and websites:</strong> these are made only for sales, so every post has a date, time, and address. See <a href="/guides/how-to-find-garage-sales-near-me/">how to find garage sales near you</a>.</li>
</ul>
<h2 id="limits">Where online groups fall short</h2>
<ul>
<li><strong>Posts get buried.</strong> Sale posts mix with items for sale, questions, and chat, and older posts drop out of sight fast.</li>
<li><strong>There's no map.</strong> You have to copy each address into a maps app to plan a route.</li>
<li><strong>Every town has its own group.</strong> Covering a wider area means joining and checking several groups.</li>
<li><strong>Details are often missing.</strong> Posts can leave out the date, hours, or exact address, and you have to ask in the comments.</li>
<li><strong>You need an account</strong>, and private groups need approval before you can see anything.</li>
</ul>
<h2 id="app">See every sale on one map</h2>
<p>Find Garage and Yard Sale lists garage, yard, and estate sales with their dates, times, addresses, and photos, so you don't have to search group by group. It's free to browse and free to post.</p>
<ol>
<li>Open <a href="/sales">Find Sales</a> on the website, or open Explore in the app with location on.</li>
<li>Set the dates you want, such as this weekend.</li>
<li>Open any sale for directions, or browse <a href="/garage-sales/">sales by state and city</a>.</li>
</ol>
${appButtons}
<h2 id="tips">Tips for planning your route</h2>
<ul>
<li><strong>Check on Thursday or Friday.</strong> ${escapeHtml(statsSentence(stats))}</li>
<li><strong>Start early.</strong> The most common start times are ${stats.topStartHours.join(" and ")}, and the best items go first.</li>
<li><strong>Look for multi-family and neighborhood sales.</strong> Several sales on one street means more to see with less driving.</li>
<li><strong>Bring cash and small bills</strong>, though some sellers take payment apps.</li>
</ul>
<p>Holding your own sale? Post it in your local groups and <a href="/guides/how-to-post-a-garage-sale-online-free/">post it free on Find Garage and Yard Sale</a> so buyers searching by map can find it too.</p>
</div>`,
  faq: [
    {
      question: "How do I find yard sale groups on Facebook?",
      answer: "Search Facebook for \"yard sale\", \"garage sale\", or \"buy sell trade\" plus your town or county, filter the results to Groups, and join the active ones with recent posts.",
    },
    {
      question: "Does Facebook Marketplace show garage sales?",
      answer: "Sometimes. Marketplace is mainly for single items, but some sellers post their whole sale. Search \"garage sale\" or \"yard sale\" and set your location and distance.",
    },
    {
      question: "What is the best way to find yard sales near me?",
      answer: "Local Facebook groups and Craigslist have many posts, but no map and often no dates. A garage sale app such as Find Garage and Yard Sale shows upcoming sales on a map with dates and times, and it's free.",
    },
    {
      question: "Can I post my garage sale in Facebook groups?",
      answer: "Yes, if the group allows it. Read the group's rules first. You can also post your sale free on Find Garage and Yard Sale so people searching by map find it.",
    },
  ],
});

const findGuide = (stats, states) => ({
  slug: "how-to-find-garage-sales-near-me",
  title: "How to Find Garage and Yard Sales Near You",
  description:
    "Find garage and yard sales near you on findgarageandyardsale.com or in the free app. Filter by date and sale type, or browse sales by state and city.",
  answer:
    "Search Find Sales on findgarageandyardsale.com, or use the free Find Garage and Yard Sale app to see sales near your location. Filter by date and sale type, or browse sales by state and city.",
  body: () => `<div class="prose">
<nav class="toc" aria-label="On this page"><strong>On this page</strong><ul>
<li><a href="#website">On the website</a></li><li><a href="#app">In the app</a></li><li><a href="#location">By state and city</a></li><li><a href="#online">On Facebook and other sites</a></li><li><a href="#when">When to look</a></li></ul></nav>
<h2 id="website">On the website</h2>
<ol>
<li>Open <a href="/sales">Find Sales</a>.</li>
<li>Type a city, ZIP code, or item in the search box.</li>
<li>Set the from and to dates to see sales in that window.</li>
<li>Filter by sale type: all, garage, yard, or estate.</li>
<li>Open a sale to see its address, dates, times, and photos.</li>
</ol>
<p><a class="btn" href="/sales">Find sales now</a></p>
<h2 id="app">In the app</h2>
<ol>
<li>Install the free Find Garage and Yard Sale app and allow location access.</li>
<li>Open the Explore tab to see sales around you.</li>
<li>Search by keyword or ZIP code.</li>
<li>Filter by date, such as today, this week, this month, or your own date range, and by category.</li>
<li>Open a sale for directions, or share it with a friend.</li>
</ol>
${appButtons}
<h2 id="location">By state and city</h2>
<p>Each state and city page lists upcoming sales and recent activity, including the most common sale days and popular categories. Start with these states, or <a href="/garage-sales/">see every location</a>.</p>
<div class="pills">${topStateLinks(states)}</div>
<h2 id="online">On Facebook and other sites</h2>
<p>Local Facebook groups, Facebook Events, Nextdoor, and Craigslist's "garage &amp; moving sales" section also have sale posts. See <a href="/guides/how-to-find-yard-sales-on-facebook/">how to find yard sales on Facebook and online groups</a> for how to search each one.</p>
<h2 id="when">When to look</h2>
<p>${escapeHtml(statsSentence(stats))} The most common start times are ${stats.topStartHours.join(" and ")}, so going early gives you the best choice.</p>
<p>The busiest months for listings have been ${listText(stats.busiestMonths)}. Fewer sales are listed in winter.</p>
</div>`,
  faq: [
    {
      question: "How do I find garage sales near me today?",
      answer: "In the app, open Explore with location on and filter by Today. On the website, open Find Sales and set both dates to today.",
    },
    {
      question: "Is it free to find garage sales?",
      answer: "Yes. Browsing sales on the website and in the app is free.",
    },
    {
      question: "What day are most garage sales?",
      answer: statsSentence(stats),
    },
    {
      question: "What time do garage sales start?",
      answer: `Most start at ${stats.topStartHours.join(" or ")}, and ${stats.earlyStartShare}% start at 9 AM or earlier.`,
    },
  ],
});

const priceGuide = (stats, pricing, year) => ({
  slug: "how-to-price-garage-sale-items",
  title: `Garage Sale Pricing Guide ${year}: How to Price Items`,
  description: `A ${year} garage sale price list for ${PRICE_TABLE.flatMap(([, rows]) => rows).length} common items, plus how to price fast: 10% to 30% of the new price, round numbers, and a label on everything.`,
  answer:
    `Price most items at 10% to 30% of what they cost new, mark every item or table clearly, and keep prices low and round. $${pricing.topPrice} is the most common price sellers list on Find Garage and Yard Sale.`,
  body: () => `<div class="prose">
<nav class="toc" aria-label="On this page"><strong>On this page</strong><ul>
<li><a href="#rules">Basic rules</a></li><li><a href="#formula">A quick pricing formula</a></li><li><a href="#guide">Price list by item</a></li><li><a href="#steps">How to price your sale, step by step</a></li><li><a href="#worth">How to tell if something is worth more</a></li><li><a href="#sellers">What sellers on Find Garage and Yard Sale charge</a></li><li><a href="#day">On the day</a></li></ul></nav>
<h2 id="rules">Basic rules</h2>
<ul>
<li><strong>Start at 10% to 30% of the new price.</strong> Use the top of that range for items in great condition and the bottom for worn ones.</li>
<li><strong>Keep prices round.</strong> 25¢, 50¢, $1, $5, and $10 make change easy and speed up checkout.</li>
<li><strong>Mark everything.</strong> Use stickers, masking tape, or a sign for each table. Many buyers won't ask, and unmarked items often don't sell.</li>
<li><strong>Group cheap items.</strong> A sign saying "everything on this table $1" saves you time, and so does a box of free items.</li>
<li><strong>Check before you price high.</strong> For anything you think is valuable, such as antiques, collectibles, or fine jewelry, look up recent sold prices online first.</li>
<li><strong>Remember your goal.</strong> If you want things gone, price to sell. Anything left over has to go back in the house.</li>
</ul>
<p>The same prices work for yard sales, tag sales, rummage sales, and moving sales.</p>
<h2 id="formula">A quick pricing formula</h2>
<p>Take what the item would cost new today, then multiply by its condition:</p>
<div class="table-wrap"><table>
<thead><tr><th scope="col">Condition</th><th scope="col">Price</th><th scope="col">Example: a $40 item</th></tr></thead>
<tbody><tr><td>Like new, or new with tags</td><td>About 30% of new</td><td>$12, so price it $10 or $12</td></tr>
<tr><td>Good, with light wear</td><td>About 20% of new</td><td>$8, so price it $8</td></tr>
<tr><td>Worn, but works</td><td>About 10% of new</td><td>$4, so price it $4 or $5</td></tr></tbody>
</table></div>
<p>Round to the nearest price that's easy to make change for. Then check the list below to see if the result is in the usual range for that kind of item.</p>
<h2 id="guide">Price list by item</h2>
<p>These are typical starting prices for items in good, used condition. Prices vary by area, so adjust for your neighborhood.</p>
<div class="table-wrap"><table>
<thead><tr><th scope="col">Item</th><th scope="col">Typical price</th><th scope="col">Tip</th></tr></thead>
<tbody>${priceRows()}</tbody>
</table></div>
<h2 id="steps">How to price your sale, step by step</h2>
<ol>
<li><strong>Sort everything into groups</strong>, such as clothes, kitchen, toys, and tools. Similar items get similar prices, which makes pricing faster.</li>
<li><strong>Pull out anything that might be valuable</strong> and check it before you price it (see the next section).</li>
<li><strong>Price the big items one by one.</strong> Furniture, electronics, bikes, and tools each get their own label.</li>
<li><strong>Price small items by the table or box.</strong> A sign like "all books $1" or "everything in this box 50¢" saves hours.</li>
<li><strong>Use colored stickers</strong> if you have lots of small things: for example, yellow for 25¢, green for $1, and blue for $5, with a sign that explains the colors.</li>
<li><strong>Decide your end-of-day deal now</strong>, such as half price after 1 PM or "fill a bag for $5", so you're not deciding under pressure.</li>
</ol>
<h2 id="worth">How to tell if something is worth more</h2>
<ul>
<li><strong>Search sold listings, not asking prices.</strong> On eBay, filter by "Sold items" to see what people actually paid.</li>
<li><strong>Look for makers' marks</strong> on the bottom of dishes, furniture drawers, and jewelry clasps. A known brand or signature can be worth far more.</li>
<li><strong>Watch for categories that collectors want</strong>, such as vintage toys in the box, old video games, sports cards, vinyl records, cast iron pans, and mid-century furniture.</li>
<li><strong>Get an appraisal</strong> for fine jewelry, art, and antiques before selling them at a garage sale price.</li>
</ul>
<h2 id="sellers">What sellers on Find Garage and Yard Sale charge</h2>
<p>Of ${pricing.listings} sales listed on Find Garage and Yard Sale, ${pricing.priced} mention prices in their listing. ${pricing.oneDollarShare}% of those advertise items at $1 or less, and $${pricing.topPrice} is the price they mention most often.</p>
<ul>
<li><strong>${pricing.mustGo} listings</strong> say things like "everything must go" or "priced to sell".</li>
<li><strong>${pricing.fillABag} listings</strong> offer a "fill a bag" deal, where buyers pay one price for a bag of items.</li>
<li><strong>${pricing.haggling} listings</strong> invite offers or say prices are negotiable.</li>
<li><strong>${pricing.digital} listings</strong> mention payment apps or cards, such as Venmo or Zelle, as well as cash.</li>
</ul>
<p>Mentioning prices and payment options in your listing tells buyers what to expect before they arrive. See <a href="/guides/how-to-post-a-garage-sale-online-free/">how to post your sale for free</a>, or <a href="/garage-sales/">browse sales near you</a> to see how others price their sales.</p>
<h2 id="day">On the day</h2>
<ul>
<li><strong>Expect to haggle.</strong> Many buyers will offer less, so price slightly above your lowest acceptable amount.</li>
<li><strong>Bring change.</strong> Have plenty of $1 and $5 bills and some coins.</li>
<li><strong>Take payment apps if you can.</strong> Fewer people carry cash, and an app can save a sale.</li>
<li><strong>Cut prices late in the day.</strong> A half-price or "fill a bag" deal in the last hours clears what's left.</li>
<li><strong>Plan for leftovers.</strong> Arrange a donation pickup, or list larger items again for your next sale.</li>
</ul>
${appButtons}
</div>`,
  faq: [
    {
      question: "How much should I charge at a garage sale?",
      answer: "Start at 10% to 30% of the item's new price, depending on condition. Most clothes, books, toys, and kitchen items sell for $1 to $5.",
    },
    {
      question: "What is the most common garage sale price?",
      answer: `$${pricing.topPrice}. It's the price mentioned most often in the ${pricing.priced} listings on Find Garage and Yard Sale that include prices, and ${pricing.oneDollarShare}% of them advertise items at $1 or less.`,
    },
    {
      question: "Should I price every item?",
      answer: "Yes, or price by table with a clear sign. Many buyers won't ask about an unmarked item.",
    },
    {
      question: "How do I price furniture at a garage sale?",
      answer: "Around 20% to 30% of the retail price for pieces in good condition. Solid wood and well-known brands can go higher.",
    },
    {
      question: "How much should I charge for clothes at a garage sale?",
      answer: "$1 to $5 for adult clothing and 50¢ to $3 for kids' clothing. Coats, boots, and brand names with tags can go higher. Bundling by size helps clothes sell faster.",
    },
    {
      question: "How do I know what something is worth?",
      answer: "Search sold listings on eBay, not asking prices, to see what people actually paid. Check for makers' marks, and get fine jewelry, art, and antiques appraised.",
    },
    {
      question: "Should I price items or let buyers make offers?",
      answer: "Price them. Buyers can still haggle, but many won't ask about an unmarked item. Start slightly above the lowest price you'd accept.",
    },
  ],
});

// How sellers labeled their sales, and what kinds of sale they described
export const saleTypeStats = (listings) => {
  const texts = listings.map(listingText);
  const count = (pattern) => texts.filter((text) => pattern.test(text)).length;
  const types = tally(listings.map((listing) => String(listing.type || "").toLowerCase()));
  const total = listings.length || 1;
  return {
    listings: listings.length,
    garageShare: percent(types.get("garage") || 0, total),
    yardShare: percent(types.get("yard") || 0, total),
    estate: count(/\bestate\b/),
    moving: count(/\bmoving\b/),
    multiFamily: count(/multi[\s-]?family/),
    community: count(/\bneighborhood\b|\bcommunity\b/),
  };
};

const typesGuide = (types) => ({
  slug: "garage-sale-vs-yard-sale-vs-estate-sale",
  title: "Garage Sale vs Yard Sale vs Estate Sale: Key Differences",
  description:
    "Garage and yard sales are the same kind of sale held in different spots. An estate sale sells a whole household, often run by a company. See how they compare.",
  answer:
    "Garage sales and yard sales are the same thing: a household selling things it no longer needs for a day or two, in the garage or out on the lawn. An estate sale is bigger. It sells most of a home's contents, often after a move or a death, and is usually run by a professional company inside the house.",
  body: () => `<div class="prose">
<nav class="toc" aria-label="On this page"><strong>On this page</strong><ul>
<li><a href="#compare">Side by side</a></li><li><a href="#garage-yard">Garage sale vs yard sale</a></li><li><a href="#estate">What makes an estate sale different</a></li><li><a href="#other">Other kinds of sales</a></li><li><a href="#which">Which kind should you hold?</a></li><li><a href="#buyers">Tips for buyers</a></li><li><a href="#find">Find or post any kind of sale</a></li></ul></nav>
<h2 id="compare">Side by side</h2>
<div class="table-wrap"><table>
<thead><tr><th scope="col"></th><th scope="col">Garage sale</th><th scope="col">Yard sale</th><th scope="col">Estate sale</th></tr></thead>
<tbody>
<tr><th scope="row">Who runs it</th><td>The household</td><td>The household</td><td>Often an estate sale company, sometimes the family</td></tr>
<tr><th scope="row">Where</th><td>Garage and driveway</td><td>Lawn, porch, or driveway</td><td>Inside the whole house, sometimes the garage too</td></tr>
<tr><th scope="row">What's for sale</th><td>Things the family no longer needs</td><td>Things the family no longer needs</td><td>Most of the household: furniture, kitchenware, art, jewelry, tools, and collectibles</td></tr>
<tr><th scope="row">Prices</th><td>Low, and many items cost a dollar or less</td><td>Low, and many items cost a dollar or less</td><td>Higher and closer to resale value, often cut on the last day</td></tr>
<tr><th scope="row">How long</th><td>Usually one or two days</td><td>Usually one or two days</td><td>Usually two or three days, often starting Thursday or Friday</td></tr>
<tr><th scope="row">Haggling</th><td>Expected</td><td>Expected</td><td>Limited at first, more likely on the last day</td></tr>
<tr><th scope="row">Best for buyers looking for</th><td>Bargains and everyday items</td><td>Bargains and everyday items</td><td>Furniture, antiques, and collectibles</td></tr>
</tbody>
</table></div>
<h2 id="garage-yard">Garage sale vs yard sale</h2>
<p>A garage sale and a yard sale are two names for the same kind of sale. The difference is mostly where the tables are set up: in the garage and driveway, or out on the lawn. Which name people use also depends on where they live and what they grew up saying.</p>
<p>Sellers on Find Garage and Yard Sale choose garage or yard when they post. Of ${types.listings} sales listed, ${types.garageShare}% were posted as garage sales and ${types.yardShare}% as yard sales, and buyers can expect the same kind of sale from both.</p>
<h2 id="estate">What makes an estate sale different</h2>
<ul>
<li><strong>It sells a whole household.</strong> Estate sales usually happen when someone is downsizing, moving into care, or has died, and the family needs to clear the home.</li>
<li><strong>It's often run by a company.</strong> An estate sale company sorts, prices, and displays everything, advertises the sale, and runs it on the day in return for a share of the sales.</li>
<li><strong>It happens inside the house.</strong> Buyers walk through the rooms, and nearly everything in them is for sale.</li>
<li><strong>Prices are higher.</strong> Items are priced closer to what they'd sell for secondhand online or in a shop. Many sales cut prices on the last day.</li>
<li><strong>Entry can be controlled.</strong> Popular sales may hand out numbers or keep a sign-up list so people enter in order.</li>
<li><strong>Everything is sold as is.</strong> Buyers usually take larger items away themselves, so bring help and measurements for furniture.</li>
</ul>
<p>Not every estate sale uses a company. Families sometimes run their own, which works like a large garage sale with more to choose from. On Find Garage and Yard Sale, ${types.estate} of ${types.listings} listings mention an estate sale in their title or description.</p>
<h2 id="other">Other kinds of sales</h2>
<ul>
<li><strong>Moving sale:</strong> a garage or yard sale held before a move, often with furniture and larger items. ${types.moving} listings on Find Garage and Yard Sale mention moving.</li>
<li><strong>Multi-family sale:</strong> several households selling together at one address, so there's more to see. ${types.multiFamily} listings describe themselves as multi-family.</li>
<li><strong>Neighborhood or community sale:</strong> many homes on the same street or in the same area hold sales on the same day. ${types.community} listings mention a neighborhood or community sale.</li>
<li><strong>Tag sale:</strong> another name for a garage sale, common in parts of the Northeast.</li>
<li><strong>Rummage sale:</strong> often a donated-goods sale run by a church, school, or club to raise money, though some people use the name for any garage sale.</li>
<li><strong>Flea market:</strong> many vendors selling from stalls at a set place, rather than one household selling from home.</li>
</ul>
<h2 id="which">Which kind should you hold?</h2>
<ul>
<li><strong>Hold a garage or yard sale</strong> if you're clearing out some things and are happy to price them low. You run it yourself and keep everything you make.</li>
<li><strong>Consider an estate sale company</strong> if you need to empty a whole home, have valuable furniture, antiques, or collectibles, or don't have the time to run a sale. Ask what share they take and what happens to unsold items.</li>
<li><strong>Run your own estate-style sale</strong> if you have a full house to clear but mostly everyday items. Open the house, price everything, and plan a discount on the last day.</li>
</ul>
<p>For pricing help, see the <a href="/guides/how-to-price-garage-sale-items/">garage sale pricing guide</a>.</p>
<h2 id="buyers">Tips for buyers</h2>
<ul>
<li><strong>Garage and yard sales:</strong> go early for the best choice, bring small bills, and expect to haggle.</li>
<li><strong>Estate sales:</strong> go on the first day for the best items, or the last day for the lowest prices. Check how the sale takes payment, and bring help and measurements for furniture.</li>
<li><strong>Any sale:</strong> check the dates and hours before you set off, and plan a route if several sales are near each other.</li>
</ul>
<h2 id="find">Find or post any kind of sale</h2>
<p>On <a href="/sales">Find Sales</a>, you can filter by sale type: all, garage, yard, or estate. You can also <a href="/garage-sales/">browse sales by state and city</a> or read <a href="/guides/how-to-find-garage-sales-near-me/">how to find garage sales near you</a>.</p>
<p>Holding a sale of your own? <a href="/guides/how-to-post-a-garage-sale-online-free/">Post it free in the app</a>. Choose garage or yard as the sale type. For an estate or moving sale, say so in the title, such as "Estate sale: whole house of furniture and tools", so buyers know what to expect.</p>
${appButtons}
</div>`,
  faq: [
    {
      question: "Is a yard sale the same as a garage sale?",
      answer: "Yes. Both are a household selling things it no longer needs, usually for a day or two. A garage sale is set up in the garage or driveway and a yard sale on the lawn, but buyers can expect the same kinds of items and prices.",
    },
    {
      question: "What is the difference between an estate sale and a garage sale?",
      answer: "An estate sale sells most of a home's contents, usually inside the house, and is often run by a professional company. A garage sale is smaller, run by the household, and sells only the things they no longer need.",
    },
    {
      question: "Are estate sales more expensive than garage sales?",
      answer: "Usually, yes. Estate sale prices are closer to resale value, while garage sale prices are low and many items cost a dollar or less. Estate sales often cut prices on the last day.",
    },
    {
      question: "What is a tag sale?",
      answer: "A tag sale is another name for a garage sale. The name is common in parts of the Northeast.",
    },
    {
      question: "Which is more common, garage sales or yard sales?",
      answer: `On Find Garage and Yard Sale, ${types.garageShare}% of ${types.listings} sales were posted as garage sales and ${types.yardShare}% as yard sales.`,
    },
    {
      question: "Can I post an estate sale on Find Garage and Yard Sale?",
      answer: "Yes, and it's free. Choose garage or yard as the sale type in the app, and say it's an estate sale in the title so buyers know what to expect.",
    },
  ],
});

export const buildGuides = (listings, states, year = new Date().getUTCFullYear()) => {
  const stats = nationalStats(listings);
  const pricing = pricingStats(listings);
  const types = saleTypeStats(listings);
  return [postGuide(stats), findGuide(stats, states), priceGuide(stats, pricing, year), socialGuide(stats), typesGuide(types)].map((guide) => ({
    ...guide,
    path: `/guides/${guide.slug}/`,
  }));
};

export const renderGuidePage = (guide, today) => {
  const crumbs = [
    { name: "Home", path: "/" },
    { name: "Guides", path: "/guides/" },
    { name: guide.title, path: guide.path },
  ];
  const body = `${heroHtml(guide.title, guide.answer, today)}
${guide.body()}
${faqHtml(guide.faq)}`;
  return layout({
    title: withBrand(guide.title),
    description: guide.description,
    path: guide.path,
    crumbs,
    body,
    schemas: [breadcrumbSchema(crumbs), articleSchema(guide, today), faqSchema(guide.faq)],
  });
};

export const renderGuidesIndex = (guides, today) => {
  const crumbs = [
    { name: "Home", path: "/" },
    { name: "Guides", path: "/guides/" },
  ];
  const description = "Step-by-step guides for finding garage and yard sales and posting your own for free.";
  const body = `${heroHtml("Garage Sale Guides", description, today)}
<section><div class="grid">${guides
    .map((guide) => `<a class="card" href="${guide.path}"><h3>${escapeHtml(guide.title)}</h3><span class="place-count">${escapeHtml(guide.answer.split(". ")[0])}.</span></a>`)
    .join("")}</div></section>`;
  return layout({
    title: "Garage Sale Guides | Find Garage and Yard Sale",
    description,
    path: "/guides/",
    crumbs,
    body,
    schemas: [breadcrumbSchema(crumbs)],
  });
};
