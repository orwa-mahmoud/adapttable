/**
 * The components and helpers of the kit under test that the shared suites
 * drive, by their shipped names. `kit-under-test/src` is the kit's own entry;
 * see `kitFeatures` for how the name reaches the kit whose tests run.
 */
import * as commandPaletteEntry from "kit-under-test/command-palette";
import * as pivotEntry from "kit-under-test/pivot";
import * as sidePanelEntry from "kit-under-test/side-panel";
import * as kitEntry from "kit-under-test/src";
import * as statusBarEntry from "kit-under-test/status-bar";

import type { AngularKitComponents } from "./kit";

/** The kit under test's own components, as far as it ships them. */
export const kitComponents: Partial<AngularKitComponents> = {
  ...kitEntry,
  ...commandPaletteEntry,
  ...pivotEntry,
  ...sidePanelEntry,
  ...statusBarEntry,
};
