import ui from "@nuxt/ui/vue-plugin";
import { it } from "vitest";

import { columnPinTests } from "../../vue/test/kit/columnPinLook";
import { nuxtColumnMenuSlots } from "../src/columns/nuxtColumnMenuSlots";

for (const test of columnPinTests({
  Button: nuxtColumnMenuSlots.Button,
  primary: '[class*="bg-primary"]',
  install: (app) => {
    app.use(ui);
  },
}))
  it(test.name, test.run);
