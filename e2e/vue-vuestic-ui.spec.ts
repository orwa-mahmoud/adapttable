/** The vuestic-ui kit's overlays in a real browser: stacking, focus return and a clean console. */
import { test } from "@playwright/test";

import { vueKitProofs } from "./vue-kit-proof";

for (const scenario of vueKitProofs("vuestic-ui"))
  test(scenario.name, scenario.run);
