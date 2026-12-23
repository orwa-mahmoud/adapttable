import { it } from "vitest";
import { createVuetify } from "vuetify";
import { aliases, mdi } from "vuetify/iconsets/mdi-svg";

import { columnPinTests } from "../../vue/test/kit/columnPinLook";
import { columnControls } from "../src/columns/columnControls";

for (const test of columnPinTests({
  Button: columnControls.Button,
  primary: ".bg-primary",
  install: (app) =>
    app.use(
      createVuetify({
        ssr: true,
        icons: { defaultSet: "mdi", aliases, sets: { mdi } },
      })
    ),
}))
  it(test.name, test.run);
