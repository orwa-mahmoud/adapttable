import { Quasar } from "quasar";
import { it } from "vitest";

import { viewsTests } from "../../vue/test/kit/views";
import { DataTable } from "../src";
import { cards } from "../src/cards";

for (const test of viewsTests({
  cards,
  name: "quasar",
  DataTable,
  install: (app) => app.use(Quasar),
}))
  it(test.name, test.run);
