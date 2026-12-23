import { it } from "vitest";

import { rowRedrawTests } from "../../vue/test/kit/rowRedraws";
import { DataTable } from "../src";
import { rowDetail } from "../src/row-detail";

for (const test of rowRedrawTests({ DataTable, rowDetail }))
  it(test.name, test.run);
