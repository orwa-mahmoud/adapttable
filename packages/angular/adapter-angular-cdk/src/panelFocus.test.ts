import { InteractivityChecker } from "@angular/cdk/a11y";
import { afterEach, beforeEach, it, vi } from "vitest";

import { panelFocusTests } from "../../angular/test/kit/suites/panelFocus";
import { kit } from "../testing/kit";

beforeEach(() => {
  // The CDK focuses only a control with a size, and jsdom lays nothing out.
  vi.spyOn(InteractivityChecker.prototype, "isVisible").mockReturnValue(true);
});

afterEach(() => {
  vi.restoreAllMocks();
});

for (const test of panelFocusTests(kit)) it(test.name, test.run);
