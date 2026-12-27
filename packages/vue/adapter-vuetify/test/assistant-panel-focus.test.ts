import { it } from "vitest";
import { createVuetify } from "vuetify";
import { aliases, mdi } from "vuetify/iconsets/mdi-svg";

import { assistantPanelFocusTests } from "../../vue/test/kit/assistantPanelFocus";
import { TableAssistant } from "../src/assistant";
import DataTable from "../src/DataTable.vue";

for (const test of assistantPanelFocusTests({
  DataTable,
  TableAssistant,
  install: (app) =>
    app.use(
      createVuetify({
        ssr: true,
        icons: { defaultSet: "mdi", aliases, sets: { mdi } },
      })
    ),
}))
  it(test.name, test.run);
