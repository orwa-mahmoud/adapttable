import ui from "@nuxt/ui/vue-plugin";
import { it } from "vitest";

import { viewsTests } from "../../vue/test/kit/views";
import { DataTable } from "../src";
import { cards } from "../src/cards";
import { search } from "../src/search";

for (const test of viewsTests({
  search,
  cards,
  name: "nuxt-ui",
  DataTable,
  install: (app) => {
    app.use(ui);
  },
}))
  it(test.name, test.run);
