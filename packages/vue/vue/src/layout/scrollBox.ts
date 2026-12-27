/** The element a table's body scrolls in, for the features that follow it. */
import {
  type FeatureStateKey,
  featureStateKey,
} from "@adapttable/core/binding";

import type { FeatureMountContext } from "../features/tableFeature";

/** Told by the table's surface with each scroll box it draws. */
export const SCROLL_BOX: FeatureStateKey<HTMLElement> =
  /* @__PURE__ */ featureStateKey("vue-scroll-box");

/**
 * The table's scroll box as it stands now. A failed load takes it off the page
 * and the retry draws another one, inside the same root.
 */
export function scrollBoxOf<TRow>(
  context: Pick<FeatureMountContext<TRow>, "root" | "state">
): HTMLElement | null {
  return (
    context.state.get(SCROLL_BOX).value ??
    context.root.value?.querySelector<HTMLElement>(
      '[data-adapttable-part="scroll-box"]'
    ) ??
    null
  );
}
