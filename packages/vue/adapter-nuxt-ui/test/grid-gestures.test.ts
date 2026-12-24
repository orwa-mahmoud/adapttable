import ui from "@nuxt/ui/vue-plugin";
import { it } from "vitest";

import { gridGestureTests } from "../../vue/test/kit/gridGestures";
import { DataTable } from "../src";
import { cellNavigation } from "../src/cell-navigation";
import { editing } from "../src/editing";

for (const test of gridGestureTests({
  DataTable,
  cellNavigation,
  editing,
  install: (app) => {
    app.use(ui);
  },
}))
  it(test.name, test.run);
