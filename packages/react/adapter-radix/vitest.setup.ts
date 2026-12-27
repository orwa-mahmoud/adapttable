import "@testing-library/jest-dom/vitest";

import { configure } from "@testing-library/react";
import { expect } from "vitest";
import * as axeMatchers from "vitest-axe/matchers";

import {
  stubMatchMedia,
  stubPointerCapture,
  stubResizeObserver,
  stubScrollIntoView,
} from "../react/test/kit/jsdom";

expect.extend(axeMatchers);

// Radix Themes' select and popover, and the table's overflow hook.
stubMatchMedia();
stubResizeObserver();
stubScrollIntoView();
stubPointerCapture();

// Testing Library waits one second for an element to appear or disappear.
// That default assumes an idle machine; these suites run ten workers deep and
// a kit's own exit animation can outlast it under that load — a scheduling
// deadline expiring, not a component failing to close.
configure({ asyncUtilTimeout: 5000 });
