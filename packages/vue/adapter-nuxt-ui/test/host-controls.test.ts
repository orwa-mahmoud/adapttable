import ui from "@nuxt/ui/vue-plugin";
import { it } from "vitest";

import { hostControlTests } from "../../vue/test/kit/hostControls";
import { DataTable } from "../src";
import { cards } from "../src/cards";
import { filters } from "../src/filters";
import { savedViews } from "../src/saved-views";
import { search } from "../src/search";

for (const test of hostControlTests({
  search,
  cards,
  DataTable,
  filters,
  savedViews,
  install: (app) => {
    app.use(ui);
  },
}))
  it(test.name, test.run);
