import { it, vi } from "vitest";
import { createVuetify } from "vuetify";
import { aliases, mdi } from "vuetify/iconsets/mdi-svg";

import { dateOnDemandTests } from "../../vue/test/kit/dateOnDemand";
import { DataTable } from "../src";
import { editing } from "../src/editing";
import { FilterHeaderRow } from "../src/header-filters";

const picker = vi.hoisted(() => {
  let open: () => void = () => undefined;
  const arrived = new Promise<void>((resolve) => {
    open = resolve;
  });
  return { loads: 0, arrived, arrive: () => open() };
});
vi.mock(import("../src/controls/VuetifyDateInput.vue"), async (original) => {
  picker.loads += 1;
  await picker.arrived;
  return original();
});

for (const test of dateOnDemandTests({
  DataTable,
  FilterHeaderRow,
  editing,
  install: (app) =>
    app.use(
      createVuetify({
        ssr: true,
        icons: { defaultSet: "mdi", aliases, sets: { mdi } },
      })
    ),
  picker: { loads: () => picker.loads, arrive: picker.arrive },
}))
  it(test.name, test.run);
