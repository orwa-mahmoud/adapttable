import ui from "@nuxt/ui/vue-plugin";
import { it } from "vitest";

import { editConflictTests } from "../../vue/test/kit/editConflict";
import { DataTable } from "../src";
import { editing, rowEditing } from "../src/editing";

for (const test of editConflictTests({
  DataTable,
  editing,
  rowEditing,
  install: (app) => {
    app.use(ui);
  },
}))
  it(test.name, test.run);
