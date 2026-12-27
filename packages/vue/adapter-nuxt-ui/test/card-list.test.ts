import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

import ui from "@nuxt/ui/vue-plugin";
import { it } from "vitest";
import { parse } from "vue/compiler-sfc";

import { cardListTests } from "../../vue/test/kit/cardList";
import { DataTable } from "../src";
import { cards } from "../src/cards";
import { rowEditing } from "../src/editing";
import { grouping } from "../src/grouping";
import { rowDetail } from "../src/row-detail";
import { rowPinning } from "../src/row-pinning";
import { selection } from "../src/selection";

const source = createRequire(import.meta.url).resolve("../src/DataTable.vue");
const css = parse(readFileSync(source, "utf8"))
  .descriptor.styles.map((style) => style.content)
  .join("\n");

for (const test of cardListTests({
  cards,
  DataTable,
  css,
  grouping,
  rowDetail,
  rowEditing,
  rowPinning,
  selection,
  install: (app) => {
    app.use(ui);
  },
}))
  it(test.name, test.run);
