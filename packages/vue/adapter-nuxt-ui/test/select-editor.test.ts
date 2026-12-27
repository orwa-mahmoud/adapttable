import ui from "@nuxt/ui/vue-plugin";
import { it } from "vitest";

import { selectEditorTests } from "../../vue/test/kit/selectEditor";
import { DataTable } from "../src";
import { batchEditing, editing } from "../src/editing";

for (const test of selectEditorTests({
  DataTable,
  batchEditing,
  editing,
  install: (app) => {
    app.use(ui);
  },
}))
  it(test.name, test.run);
