import "@angular/compiler";

import { setupTestBed } from "@analogjs/vitest-angular/setup-testbed";
import { TestBed } from "@angular/core/testing";

// Zoneless, as Angular runs by default: change detection follows signals.
setupTestBed();

// The native reference-kit contracts also run here. JSDOM has no layout
// observer; individual geometry tests supply measurements and callbacks.
vi.stubGlobal(
  "ResizeObserver",
  class {
    observe = vi.fn();
    unobserve = vi.fn();
    disconnect = vi.fn();
  }
);

// The reference kit's own suites run here too, on the parts its setup composes.
// Loaded for them alone: a binding test replaces modules before it loads them.
beforeEach(async ({ task }) => {
  if (!task.file.name.includes("adapter-angular-unstyled")) return;
  const { provideComposedParts } = await import("./test/kit/composedParts");
  TestBed.configureTestingModule({ providers: [provideComposedParts()] });
});
