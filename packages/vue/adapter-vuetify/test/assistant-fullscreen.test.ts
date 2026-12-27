import { it } from "vitest";
import { createVuetify } from "vuetify";
import { aliases, mdi } from "vuetify/iconsets/mdi-svg";

import { assistantFullscreenTests } from "../../vue/test/kit/assistantFullscreen";
import { tableAssistant } from "../src/assistant";
import DataTable from "../src/DataTable.vue";
import { fullscreen } from "../src/fullscreen";

for (const test of assistantFullscreenTests({
  DataTable,
  fullscreen,
  tableAssistant,
  install: (app) =>
    app.use(
      createVuetify({
        ssr: true,
        icons: { defaultSet: "mdi", aliases, sets: { mdi } },
      })
    ),
}))
  it(test.name, test.run);
