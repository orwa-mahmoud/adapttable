import { Quasar } from "quasar";
import { it } from "vitest";

import { columnLayoutFeatureTests } from "../../vue/test/kit/columnLayoutFeature";
import { DataTable } from "../src";
import { cards } from "../src/cards";
import { columnLayout } from "../src/column-layout";

for (const test of columnLayoutFeatureTests({
  cards,
  DataTable,
  columnLayout,
  install: (app) => app.use(Quasar),
}))
  it(test.name, test.run);
