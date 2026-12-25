import "@angular/compiler";

import { setupTestBed } from "@analogjs/vitest-angular/setup-testbed";

import { provideComposedParts } from "../angular/test/kit/composedParts";

// Zoneless, as Angular runs by default: change detection follows signals.
setupTestBed({ providers: [provideComposedParts()] });

vi.stubGlobal(
  "ResizeObserver",
  class {
    observe = vi.fn();
    unobserve = vi.fn();
    disconnect = vi.fn();
  }
);
