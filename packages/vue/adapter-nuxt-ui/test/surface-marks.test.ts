import ui from "@nuxt/ui/vue-plugin";
import { it } from "vitest";

import { surfaceMarkTests } from "../../vue/test/kit/surfaceMarks";
import { DataTable } from "../src";
import { rowActions } from "../src/row-actions";
import { selection } from "../src/selection";

for (const test of surfaceMarkTests({
  DataTable,
  selection,
  rowActions,
  install: (app) => {
    app.use(ui);
  },
}))
  it(test.name, test.run);
