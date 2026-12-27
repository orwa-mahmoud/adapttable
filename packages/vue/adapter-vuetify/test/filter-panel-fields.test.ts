import { it } from "vitest";
import { createVuetify } from "vuetify";
import { aliases, mdi } from "vuetify/iconsets/mdi-svg";

import { filterPanelFieldsTests } from "../../vue/test/kit/filterPanelFields";
import { DataTable } from "../src";
import { filters, filtersDeclared, textFilterWidget } from "../src/filters";

for (const test of filterPanelFieldsTests({
  DataTable,
  filters,
  filtersDeclared,
  textFilterWidget,
  install: (app) =>
    app.use(
      createVuetify({
        ssr: true,
        icons: { defaultSet: "mdi", aliases, sets: { mdi } },
      })
    ),
}))
  it(test.name, test.run);
