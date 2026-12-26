import ui from "@nuxt/ui/vue-plugin";
import { it } from "vitest";

import { emptyUnderHeaderTests } from "../../vue/test/kit/emptyUnderHeader";
import { DataTable } from "../src";
import { cards } from "../src/cards";
import { filters } from "../src/filters";
import { headerFilters } from "../src/header-filters";
import { search } from "../src/search";

for (const test of emptyUnderHeaderTests({
  search,
  cards,
  DataTable,
  filters,
  headerFilters,
  install: (app) => {
    app.use(ui);
  },
}))
  it(test.name, test.run);
