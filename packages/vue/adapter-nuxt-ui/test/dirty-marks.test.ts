import ui from "@nuxt/ui/vue-plugin";
import { it } from "vitest";

import { dirtyMarksTests } from "../../vue/test/kit/dirtyMarks";
import { DataTable } from "../src";
import { cards } from "../src/cards";
import { dirtyIndicators, editing } from "../src/editing";

for (const test of dirtyMarksTests({
  cards,
  name: "nuxt-ui",
  DataTable,
  dirtyIndicators,
  editing,
  install: (app) => {
    app.use(ui);
  },
}))
  it(test.name, test.run);
