import { type ControlHint, hintsOnDemand } from "@adapttable/vue/adapter";
import type { VNodeChild } from "vue";

import { underNuxtApp } from "../libraryEnvironment";

/** How long the pointer rests before a hint opens, as in Nuxt UI's `UApp`. */
const DELAY_MS = 700;

const withHint = /* @__PURE__ */ hintsOnDemand(
  () => import("./NuxtTip").then((part) => part.NuxtTip),
  DELAY_MS
);

/**
 * A control with its hint in Nuxt UI's tooltip, loaded with the first pointer
 * or focus on a hinted control. The control keeps its own name; a hint that
 * says more than the name is its description. A control drawn outside any
 * `UApp`, such as a saved views panel mounted on its own, keeps the native
 * `title`.
 */
export function withNuxtHint(
  hint: ControlHint,
  draw: (attrs: Record<string, unknown>) => VNodeChild
): VNodeChild {
  return underNuxtApp() ? withHint(hint, draw) : draw({ title: hint.text });
}
