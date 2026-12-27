import { Quasar } from "quasar";
import { it } from "vitest";

import { serverGroupsTests } from "../../vue/test/kit/serverGroups";
import { DataTable } from "../src";
import { editing } from "../src/editing";
import { grouping } from "../src/grouping";
import { selection } from "../src/selection";

for (const test of serverGroupsTests({
  DataTable,
  editing,
  grouping,
  selection,
  install: (app) => app.use(Quasar),
}))
  it(test.name, test.run);
