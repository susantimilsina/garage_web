// Fills the home, sales and terms pages with their content after `vite build`.
// The app takes over in the browser, exactly as before.

import { INITIAL_SALES_ID } from "../src/utils/initialSales.js";

// Used for /sale/:id, which still loads in the browser
export const SHELL_FILE = "app.html";

export const PRERENDERED = { "/": "index.html", "/sales": "sales.html", "/terms-and-conditions": "terms-and-conditions.html" };

const ROOT = '<div id="root"></div>';
// The host may serve index.html for another address. Don't flash the home page there.
const HOME_ONLY =
  '<script>if (location.pathname !== "/") document.getElementById("root").textContent = "";</script>';

const replaceOnce = (text, search, replacement) => {
  if (text.split(search).length !== 2) throw new Error(`Expected exactly one ${search} in index.html`);
  return text.replace(search, () => replacement);
};

/** Puts a rendered page into the built index.html, replacing its default title and tags. */
export const fillTemplate = (template, { html, head }, { path, initialSales } = {}) => {
  const withoutDefaults = template
    .replace(/\s*<title>[^<]*<\/title>/, "")
    .replace(/\s*<meta data-rh="true"[^>]*>/g, "");
  const data = initialSales
    ? // "<" is escaped so listing text can't close the script tag
      `<script type="application/json" id="${INITIAL_SALES_ID}">${JSON.stringify(initialSales).replace(/</g, "\\u003c")}</script>`
    : "";
  const page = replaceOnce(withoutDefaults, "</head>", `${head}\n  </head>`);
  return replaceOnce(page, ROOT, `<div id="root">${html}</div>${path === "/" ? HOME_ONLY : ""}${data}`);
};

/** Returns { file: contents } for every page, plus the empty shell. */
export const prerenderPages = (template, { renderPage, initialSales }) => {
  const files = { [SHELL_FILE]: template };
  for (const [path, file] of Object.entries(PRERENDERED)) {
    const sales = path === "/sales" ? initialSales : undefined;
    files[file] = fillTemplate(template, renderPage(path, { initialSales: sales }), { path, initialSales: sales });
  }
  return files;
};
