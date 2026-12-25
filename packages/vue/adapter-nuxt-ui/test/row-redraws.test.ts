import ui from "@nuxt/ui/vue-plugin";
import { it } from "vitest";

import { rowRedrawTests } from "../../vue/test/kit/rowRedraws";
import { DataTable } from "../src";
import { cards } from "../src/cards";
import { rowDetail } from "../src/row-detail";

for (const test of rowRedrawTests({
  cards,
  DataTable,
  rowDetail,
  install: (app) => {
    app.use(ui);
  },
}))
  it(test.name, test.run);
