import { Quasar } from "quasar";
import { it } from "vitest";

import { rowRedrawTests } from "../../vue/test/kit/rowRedraws";
import { DataTable } from "../src";
import { cards } from "../src/cards";
import { rowDetail } from "../src/row-detail";

for (const test of rowRedrawTests({
  cards,
  DataTable,
  rowDetail,
  install: (app) => app.use(Quasar),
}))
  it(test.name, test.run);
