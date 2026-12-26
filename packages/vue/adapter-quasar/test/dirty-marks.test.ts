import { Quasar } from "quasar";
import { it } from "vitest";

import { dirtyMarksTests } from "../../vue/test/kit/dirtyMarks";
import { DataTable } from "../src";
import { cards } from "../src/cards";
import { dirtyIndicators, editing } from "../src/editing";

for (const test of dirtyMarksTests({
  cards,
  name: "quasar",
  DataTable,
  dirtyIndicators,
  editing,
  install: (app) => app.use(Quasar),
}))
  it(test.name, test.run);
