import { it } from "vitest";

import { editConflictTests } from "../../vue/test/kit/editConflict";
import { DataTable } from "../src";
import { editing, rowEditing } from "../src/editing";

for (const test of editConflictTests({
  DataTable,
  editing,
  rowEditing,
}))
  it(test.name, test.run);
