import { it } from "vitest";

import { mobileCardSlotTests } from "../../vue/test/kit/mobileCardSlot";
import { DataTable } from "../src";
import { cards } from "../src/cards";
import { rowDetail } from "../src/row-detail";
import { selection } from "../src/selection";

for (const test of mobileCardSlotTests({
  selection,
  cards,
  DataTable,
  rowDetail,
}))
  it(test.name, test.run);
