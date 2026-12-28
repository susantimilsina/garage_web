// Plain links to pages made by scripts/generate-seo-pages.mjs. scripts/home-links.test.mjs checks they exist.
export const GUIDE_LINKS = [
  { name: "How to price garage sale items", path: "/guides/how-to-price-garage-sale-items/" },
  { name: "How to post a garage sale online for free", path: "/guides/how-to-post-a-garage-sale-online-free/" },
  { name: "How to find garage sales near you", path: "/guides/how-to-find-garage-sales-near-me/" },
  { name: "How to find yard sales on Facebook", path: "/guides/how-to-find-yard-sales-on-facebook/" },
  { name: "Garage sale, yard sale or estate sale?", path: "/guides/garage-sale-vs-yard-sale-vs-estate-sale/" },
];

// The states with the most listings on 2026-12-25
export const STATE_LINKS = [
  "California", "Texas", "Florida", "Illinois", "New York", "Ohio",
  "Georgia", "New Mexico", "Nevada", "Tennessee", "Michigan", "Indiana",
].map((name) => ({ name, path: `/garage-sales/${name.toLowerCase().replace(/ /g, "-")}/` }));
