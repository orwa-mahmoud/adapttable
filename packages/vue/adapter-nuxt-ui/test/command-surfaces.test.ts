import ui from "@nuxt/ui/vue-plugin";
import { it } from "vitest";

import { commandSurfacesTests } from "../../vue/test/kit/commandSurfaces";
import { DataTable } from "../src";
import { commandPalette } from "../src/command-palette";
import { contextMenu } from "../src/context-menu";

for (const test of commandSurfacesTests({
  DataTable,
  commandPalette,
  contextMenu,
  install: (app) => {
    app.use(ui);
  },
}))
  it(test.name, test.run);
