import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

import { it } from "vitest";

import { tickContrastTests } from "../../vue/test/kit/tickContrast";
import { DataTable } from "../src";
import { selection } from "../src/selection";

const source = createRequire(import.meta.url).resolve("../src/styles.css");
const css = readFileSync(source, "utf8");

for (const test of tickContrastTests({
  DataTable,
  selection,
  css,
  box: '.at-headless-checkbox[data-state="checked"]',
  prefix: "--at-headless",
}))
  it(test.name, test.run);
