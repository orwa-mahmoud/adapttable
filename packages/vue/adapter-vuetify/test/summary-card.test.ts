import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

import { it } from "vitest";
import { createVuetify } from "vuetify";
import { aliases, mdi } from "vuetify/iconsets/mdi-svg";

import { summaryCardTests } from "../../vue/test/kit/summaryCard";
import { cards } from "../src/cards";
import DataTable from "../src/DataTable.vue";

const source = createRequire(import.meta.url).resolve("../src/styles.css");

for (const test of summaryCardTests({
  cards,
  DataTable,
  css: readFileSync(source, "utf8"),
  install: (app) =>
    app.use(
      createVuetify({
        ssr: true,
        icons: { defaultSet: "mdi", aliases, sets: { mdi } },
      })
    ),
}))
  it(test.name, test.run);
