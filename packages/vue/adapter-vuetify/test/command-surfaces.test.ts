import { it } from "vitest";
import { createVuetify } from "vuetify";
import { aliases, mdi } from "vuetify/iconsets/mdi-svg";

import { commandSurfacesTests } from "../../vue/test/kit/commandSurfaces";
import { commandPalette } from "../src/command-palette";
import { contextMenu } from "../src/context-menu";
import DataTable from "../src/DataTable.vue";

for (const test of commandSurfacesTests({
  DataTable,
  commandPalette,
  contextMenu,
  install: (app) =>
    app.use(
      createVuetify({
        ssr: true,
        icons: { defaultSet: "mdi", aliases, sets: { mdi } },
      })
    ),
}))
  it(test.name, test.run);
