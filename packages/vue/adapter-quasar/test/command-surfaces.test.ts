import { Quasar } from "quasar";
import { it } from "vitest";

import { commandSurfacesTests } from "../../vue/test/kit/commandSurfaces";
import { DataTable } from "../src";
import { commandPalette } from "../src/command-palette";
import { contextMenu } from "../src/context-menu";

for (const test of commandSurfacesTests({
  DataTable,
  commandPalette,
  contextMenu,
  install: (app) => app.use(Quasar),
}))
  it(test.name, test.run);
