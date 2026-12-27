import { it } from "vitest";

import { rowRedrawTests } from "../../vue/test/kit/rowRedraws";
import { DataTable } from "../src";
import { cards } from "../src/cards";
import { rowDetail } from "../src/row-detail";

for (const test of rowRedrawTests({ cards, DataTable, rowDetail }))
  it(test.name, test.run);
