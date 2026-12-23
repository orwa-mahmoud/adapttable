import { it } from "vitest";

import { surfaceMarkTests } from "../../vue/test/kit/surfaceMarks";
import { DataTable } from "../src";
import { rowActions } from "../src/row-actions";
import { selection } from "../src/selection";

for (const test of surfaceMarkTests({
  DataTable,
  selection,
  rowActions,
}))
  it(test.name, test.run);
