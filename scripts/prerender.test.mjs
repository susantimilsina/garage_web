import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { trimSale } from "../src/utils/initialSales.js";
import { fillTemplate, prerenderPages } from "./prerender.mjs";

const template = await readFile(new URL("../index.html", import.meta.url), "utf8");
const page = { html: "<h1>Hello $& there</h1>", head: '<title data-rh="true">New</title>\n<link data-rh="true" rel="canonical" href="x">' };

test("a page gets its own content and tags instead of the defaults", () => {
  const html = fillTemplate(template, page, { path: "/sales" });
  assert.ok(html.includes('<div id="root"><h1>Hello $& there</h1></div>'));
  assert.equal(html.match(/<title/g).length, 1);
  assert.ok(!html.includes('<meta data-rh="true"'));
  assert.ok(html.includes('name="viewport"') && html.includes('"@type": "Organization"'));
  assert.ok(html.includes('src="/src/main.jsx"'));
});

test("only the home page clears itself at another address", () => {
  const files = prerenderPages(template, { renderPage: () => page, initialSales: { data: [] } });
  assert.ok(files["index.html"].includes('location.pathname !== "/") document'));
  assert.ok(!files["sales.html"].includes('location.pathname !== "/") document'));
  assert.equal(files["app.html"], template);
});

test("saved sales go on the sales page only, and can't close the script tag", () => {
  const initialSales = { data: [{ title: "</script><b>" }] };
  const files = prerenderPages(template, { renderPage: () => page, initialSales });
  const saved = files["sales.html"].match(/id="initial-sales">(.*?)<\/script>/)[1];
  assert.deepEqual(JSON.parse(saved), initialSales);
  assert.ok(!files["index.html"].includes("initial-sales"));
});

test("saved sales leave out details the cards don't show", () => {
  const saved = JSON.stringify(
    trimSale({
      id: 1,
      title: "Sale",
      description: "Call 555-0100",
      transaction_id: "txn-secret",
      user: { email: "a@b.c" },
      location: { locality: "Austin", apartment_number: "Unit 9", latitude: 30.27 },
      images: [{ file: "a.jpg", owner: "secret" }, { file: "b.jpg" }],
    })
  );
  for (const secret of ["555-0100", "txn-secret", "a@b.c", "Unit 9", "30.27", "secret", "b.jpg"]) {
    assert.ok(!saved.includes(secret), `saved sale contains ${secret}`);
  }
  assert.ok(saved.includes("Austin"));
});

test("a changed index.html stops the build instead of publishing empty pages", () => {
  assert.throws(() => fillTemplate("<head></head><body></body>", page, { path: "/" }));
});
