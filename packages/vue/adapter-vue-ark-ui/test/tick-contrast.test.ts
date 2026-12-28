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
  box: '.adapttable-ark-ui-checkbox-control[data-state="checked"]',
  prefix: "--adapttable-ark-ui",
}))
  it(test.name, test.run);
