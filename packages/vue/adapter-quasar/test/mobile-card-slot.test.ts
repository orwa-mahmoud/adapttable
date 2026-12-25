import { Quasar } from "quasar";
import { it } from "vitest";

import { mobileCardSlotTests } from "../../vue/test/kit/mobileCardSlot";
import { DataTable } from "../src";
import { cards } from "../src/cards";
import { rowDetail } from "../src/row-detail";

for (const test of mobileCardSlotTests({
  cards,
  DataTable,
  rowDetail,
  install: (app) => app.use(Quasar),
}))
  it(test.name, test.run);
