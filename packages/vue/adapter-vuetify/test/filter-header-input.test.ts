import { it } from "vitest";
import { createVuetify } from "vuetify";
import { aliases, mdi } from "vuetify/iconsets/mdi-svg";

import { filterHeaderInputTests } from "../../vue/test/kit/filterHeaderInput";
import { FilterHeaderRow } from "../src/header-filters";

for (const test of filterHeaderInputTests({
  name: "vuetify",
  FilterHeaderRow,
  install: (app) =>
    app.use(
      createVuetify({
        ssr: true,
        icons: { defaultSet: "mdi", aliases, sets: { mdi } },
      })
    ),
}))
  it(test.name, test.run);
