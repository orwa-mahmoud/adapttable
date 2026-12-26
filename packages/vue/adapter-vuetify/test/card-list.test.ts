import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

import { it } from "vitest";
import { createVuetify } from "vuetify";
import { aliases, mdi } from "vuetify/iconsets/mdi-svg";

import { cardListTests } from "../../vue/test/kit/cardList";
import { cards } from "../src/cards";
import DataTable from "../src/DataTable.vue";
import { rowEditing } from "../src/editing";
import { grouping } from "../src/grouping";
import { rowDetail } from "../src/row-detail";
import { rowPinning } from "../src/row-pinning";
import { selection } from "../src/selection";

const source = createRequire(import.meta.url).resolve("../src/styles.css");
const css = readFileSync(source, "utf8");

for (const test of cardListTests({
  cards,
  DataTable,
  css,
  grouping,
  rowDetail,
  rowEditing,
  rowPinning,
  selection,
  install: (app) =>
    app.use(
      createVuetify({
        ssr: true,
        icons: { defaultSet: "mdi", aliases, sets: { mdi } },
      })
    ),
}))
  it(test.name, test.run);
