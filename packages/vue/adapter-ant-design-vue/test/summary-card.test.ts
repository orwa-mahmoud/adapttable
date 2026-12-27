import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

import { it } from "vitest";
import { parse } from "vue/compiler-sfc";

import { summaryCardTests } from "../../vue/test/kit/summaryCard";
import { DataTable } from "../src";
import { cards } from "../src/cards";

const source = createRequire(import.meta.url).resolve("../src/DataTable.vue");
const css = parse(readFileSync(source, "utf8"))
  .descriptor.styles.map((style) => style.content)
  .join("\n");

for (const test of summaryCardTests({ cards, DataTable, css }))
  it(test.name, test.run);
