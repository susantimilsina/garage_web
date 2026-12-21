import {
  APP_STORE_URL,
  PLAY_STORE_URL,
  breadcrumbSchema,
  escapeHtml,
  faqHtml,
  layout,
} from "./seo-pages.mjs";

export const POST_PATH = "/post/";

const campaignUrl = (url) => `${url}&utm_campaign=post_page`;

const storeButtons = (spot) => `<div class="store-row">
<a class="btn" data-store="app-store" data-spot="${spot}" href="${escapeHtml(campaignUrl(APP_STORE_URL))}">Get the iPhone app</a>
<a class="btn btn-outline" data-store="google-play" data-spot="${spot}" href="${escapeHtml(campaignUrl(PLAY_STORE_URL))}">Get the Android app</a></div>`;

const PAGE_STYLES = `<style>
.post-hero{display:grid;gap:24px;align-items:center}
.post-hero .lead{font-size:18px;margin:0 0 16px}
.store-row{display:flex;flex-wrap:wrap;gap:12px;margin:0}
.store-row .btn{padding:12px 22px;border:2px solid #255099;text-align:center}
.small{font-size:14px;color:#524342;margin:12px 0 0}
.example{max-width:340px;width:100%;margin:0 auto;padding:0;overflow:hidden}
.example .example-label{margin:0;padding:8px 16px;background:#EEF3FB;color:#255099;font-size:13px;font-weight:600}
.example-body{padding:16px}
.example h2{font-size:19px;margin:8px 0}
.example p{margin:8px 0 0;font-size:15px}
.steps{list-style:none;margin:0;padding:0;display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));counter-reset:step}
.steps li{counter-increment:step;background:#fff;border-radius:14px;padding:16px;box-shadow:0 1px 6px rgba(38,36,55,.1)}
.steps li:before{content:counter(step);display:flex;align-items:center;justify-content:center;width:32px;height:32px;margin-bottom:8px;border-radius:50%;background:#368841;color:#fff;font-weight:600}
.steps strong{display:block}
@media(min-width:760px){.post-hero{grid-template-columns:1.3fr 1fr}}
@media(max-width:480px){.store-row .btn{width:100%}.on-android [data-store=google-play]{order:-1}}
.on-android [data-store=google-play]{background:#255099;color:#fff}
.on-android [data-store=app-store]{background:#fff;color:#255099}
</style>`;

// Counts page views and store taps with plain requests that show up in the hosting's own
// visit logs. No cookies, no IDs and no outside service. A failed request never blocks the link.
const TAP_SCRIPT = `<script>
(function(){
if(/Android/i.test(navigator.userAgent))document.documentElement.className+=" on-android";
var from=(new URLSearchParams(location.search).get("utm_source")||"none").replace(/[^a-z0-9_-]/gi,"").slice(0,30)||"none";
function count(name,spot){try{fetch("/tap/"+name+".txt?from="+from+"&spot="+spot,{keepalive:true,cache:"no-store"}).catch(function(){})}catch(e){}}
count("view","page");
document.addEventListener("click",function(e){var a=e.target.closest&&e.target.closest("a[data-store]");if(a)count(a.dataset.store,a.dataset.spot)});
})();
</script>`;

const listText = (items) => `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;

export const renderPostPage = (stats) => {
  const crumbs = [
    { name: "Home", path: "/" },
    { name: "Post Your Sale", path: POST_PATH },
  ];
  const faq = [
    { question: "Is it really free?", answer: "Yes. Posting a sale and browsing sales are both free, and the app is free to download." },
    {
      question: "Can I post from this website?",
      answer: "Not yet. You post in the Find Garage and Yard Sale app on iPhone or Android. Your sale then shows in the app and on this website.",
    },
    {
      question: "Who can see my address?",
      answer: "Everyone. The address you enter is shown publicly with your sale, so buyers can find it. Only post an address you're happy to share.",
    },
    { question: "Can I change or remove my sale?", answer: "You can edit it in the app, under My Sales. To take a sale down, email hello@findgarageandyardsale.com from the address you signed up with." },
    { question: "Do buyers pay through the app?", answer: "No. Buyers pay you in person at your sale. The app doesn't handle payments between you and them." },
  ];
  const body = `${PAGE_STYLES}
<div class="post-hero">
<div>
<h1>Post your garage sale for free</h1>
<p class="lead">Add your garage, yard or estate sale in our free app. People looking for sales can find it in the app and on this website, with your photos, dates, times and address.</p>
${storeButtons("top")}
<p class="small">No listing fee. You'll need a free account.</p>
</div>
<div class="card example">
<p class="example-label">Example of a sale listing</p>
<div class="example-body">
<span class="chip chip-green">Garage</span>
<h2>Moving sale: furniture, tools and kids' clothes</h2>
<p>Saturday, 8 AM to 2 PM<br>Your street, city and ZIP code</p>
<p>Oak table, bookshelves, garden tools, toys and clothes in sizes 4 to 8. Everything must go.</p>
</div></div>
</div>
</div>
<section><h2>How it works</h2>
<ol class="steps">
<li><strong>Get the app</strong>Download it and create a free account.</li>
<li><strong>Add your sale</strong>Open My Sales. Enter a title, description, address and up to 4 photos.</li>
<li><strong>Choose your dates</strong>Add up to 7 dates, each with its own start and end time.</li>
<li><strong>Submit it</strong>Buyers can then find your sale in the app and on this website.</li>
</ol>
<p><a href="/guides/how-to-post-a-garage-sale-online-free/">See every step in detail</a></p></section>
<section class="prose"><h2>When do most people hold a sale?</h2>
<p>We looked at the ${stats.listings} sales on Find Garage and Yard Sale:</p>
<ul>
<li><strong>${stats.days[0].day} is the busiest day</strong>, with ${stats.days[0].share}% of sale days.</li>
<li><strong>${stats.earlyStartShare}% start by 9 AM.</strong></li>
<li><strong>${stats.multiDayShare}% run for more than one day.</strong></li>
<li><strong>The busiest months</strong> are ${escapeHtml(listText(stats.busiestMonths))}.</li>
</ul>
<p>Not sure what to charge? Use our <a href="/guides/how-to-price-garage-sale-items/">garage sale price guide</a>.</p></section>
${faqHtml(faq)}
<section class="card"><h2>Ready to post your sale?</h2>
${storeButtons("bottom")}</section>
${TAP_SCRIPT}`;
  // Made for ads and social posts. noindex, so it doesn't compete with the posting guide in search.
  return layout({
    title: "Post Your Garage Sale for Free | Find Garage and Yard Sale",
    description: "List your garage, yard or estate sale free in the Find Garage and Yard Sale app, with photos, dates, times and your address.",
    path: POST_PATH,
    robots: "noindex, follow",
    crumbs,
    body,
    schemas: [breadcrumbSchema(crumbs)],
  });
};
