import assert from "node:assert/strict";
import { test } from "node:test";

import { createWebFonts, FONTS_PATH } from "./web-fonts.mjs";

const SHEET = "https://fonts.googleapis.com/css2?family=One&display=swap";
const FILE = "https://fonts.gstatic.com/s/one/v1/one.woff2";

function google({ failures = 0 } = {}) {
  const asked = [];
  let left = failures;
  const fetch = async (address) => {
    asked.push(address);
    if (left > 0) {
      left -= 1;
      throw new TypeError("fetch failed");
    }
    return address === SHEET
      ? new Response(`@font-face{src:url(${FILE}) format("woff2")}`, {
          headers: { "content-type": "text/css; charset=utf-8" },
        })
      : new Response("glyphs", { headers: { "content-type": "font/woff2" } });
  };
  return { asked, fetch };
}

const page = (address) => `<link rel="stylesheet" href="${address}" />`;

test("a page's fonts are asked for once and served from the site", async () => {
  const { asked, fetch } = google();
  const fonts = createWebFonts({ fetch });
  const [first, second] = await Promise.all([
    fonts.localize(page(SHEET)),
    fonts.localize(page(SHEET.replaceAll("&", "&amp;"))),
  ]);
  assert.equal(first, second);
  assert.doesNotMatch(first, /https:/);
  assert.ok(first.includes(FONTS_PATH));

  const path = decodeURIComponent(/href="([^"]+)"/.exec(first)[1]);
  const sheet = await fonts.read(path);
  assert.match(sheet.type, /^text\/css/);
  const file = /url\(([^)]+)\)/.exec(sheet.body.toString())[1];
  const font = await fonts.read(decodeURIComponent(file));
  assert.deepEqual([font.type, font.body.toString()], ["font/woff2", "glyphs"]);
  await fonts.read(decodeURIComponent(file));
  assert.deepEqual(asked, [SHEET, FILE]);
});

test("a short drop in the connection is tried again", async () => {
  const { fetch } = google({ failures: 2 });
  const fonts = createWebFonts({ fetch, warn: assert.fail });
  assert.doesNotMatch(await fonts.localize(page(SHEET)), /https:/);
});

test("a stylesheet that never arrives keeps its address and is reported", async () => {
  const { fetch } = google({ failures: 3 });
  const reports = [];
  const fonts = createWebFonts({
    fetch,
    warn: (message, error) => reports.push([message, error.message]),
  });
  assert.equal(await fonts.localize(page(SHEET)), page(SHEET));
  assert.deepEqual(reports, [
    [`web fonts: ${SHEET} did not arrive`, "fetch failed"],
  ]);
  assert.doesNotMatch(await fonts.localize(page(SHEET)), /https:/);
});

test("only a font the site links is read", async () => {
  const { asked, fetch } = google();
  const fonts = createWebFonts({ fetch });
  assert.equal(await fonts.read(`${FONTS_PATH}https://example.com/a`), null);
  assert.equal(await fonts.read(`${FONTS_PATH}nothing`), null);
  assert.equal(await fonts.read(FONTS_PATH + FILE), null);
  assert.deepEqual(asked, []);
});
