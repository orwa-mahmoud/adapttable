import { Quasar } from "quasar";
import { it } from "vitest";

import { reorderHandlerTests } from "../../vue/test/kit/reorderHandler";
import { DataTable } from "../src";
import { cards } from "../src/cards";
import { rowReorder } from "../src/row-reorder";

for (const test of reorderHandlerTests({
  DataTable,
  cards,
  rowReorder,
  install: (app) => app.use(Quasar),
}))
  it(test.name, test.run);
