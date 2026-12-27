import "@testing-library/jest-dom/vitest";

import { configure } from "@testing-library/react";
import { expect } from "vitest";
import * as axeMatchers from "vitest-axe/matchers";

import {
  stubMatchMedia,
  stubResizeObserver,
  stubScrollIntoView,
} from "../react/test/kit/jsdom";

expect.extend(axeMatchers);

// Mantine's and AdaptTable's media hooks, Mantine's observers and its options.
stubMatchMedia();
stubResizeObserver();
stubScrollIntoView();

// Testing Library waits one second for an element to appear or disappear.
// That default assumes an idle machine; these suites run ten workers deep and
// a kit's own exit animation can outlast it under that load — a scheduling
// deadline expiring, not a component failing to close.
configure({ asyncUtilTimeout: 5000 });
