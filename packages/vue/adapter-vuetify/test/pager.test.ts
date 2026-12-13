import { describe, it } from "vitest";
import { createVuetify } from "vuetify/framework";
import { aliases, mdi } from "vuetify/iconsets/mdi-svg";

import { pagerConformanceTests } from "../../vue/test/pagerConformance";
import { DataTable, PaginationFooter } from "../src";

describe("the pager left out — vuetify", () => {
  for (const test of pagerConformanceTests({
    name: "vuetify",
    DataTable,
    PaginationFooter,
    install: (app) => {
      app.use(
        createVuetify({
          ssr: true,
          icons: { defaultSet: "mdi", aliases, sets: { mdi } },
        })
      );
    },
  }))
    it(test.name, test.run);
});
