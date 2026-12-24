import {
  expandChevronIcon,
  FILTERS_ICON,
  isRtlElement,
  SEARCH_ICON,
} from "@adapttable/core/binding";
import { type ReactElement, useLayoutEffect, useRef } from "react";

import { useChangedState } from "./hooks/useChangedState";
import { usePrefersReducedMotion } from "./hooks/usePrefersReducedMotion";
import { IconSvg } from "./iconSvg";

/**
 * Shared chrome glyphs (currentColor, no icon-lib dependency) used by the
 * toolbar across adapters — a funnel for the Filters button and a magnifier
 * for the search field. The shapes are `@adapttable/core`'s, so every binding
 * draws the same glyph; these components draw them as React elements.
 */

/**
 * Three-line funnel glyph for the Filters button.
 *
 * @public
 */
export function FiltersIcon(): ReactElement {
  return <IconSvg icon={FILTERS_ICON} />;
}

/**
 * Magnifier glyph for the search field.
 *
 * @public
 */
export function SearchIcon(): ReactElement {
  return <IconSvg icon={SEARCH_ICON} />;
}

/**
 * Inline expand chevron: points into the row and turns to point down while
 * what it opens is open. Shared by every adapter's detail, group and tree
 * toggles, on rows and cards alike.
 *
 * Without `dir` it follows the direction of the element it is drawn in, and it
 * turns at once where motion is reduced.
 *
 * @public
 */
export function ExpandChevron({
  open,
  dir,
}: Readonly<{ open: boolean; dir?: "rtl" | "ltr" }>): ReactElement {
  const still = usePrefersReducedMotion();
  const host = useRef<HTMLSpanElement>(null);
  const [rtl, setRtl] = useChangedState(false);
  // Read once it is in the page, and again with each drawing: the direction may
  // come from any element above, and changes with the reader's language. The
  // same answer again draws nothing.
  useLayoutEffect(() => {
    if (dir === undefined) setRtl(isRtlElement(host.current));
  });
  const icon = expandChevronIcon({ open, dir: dir ?? (rtl ? "rtl" : "ltr") });
  const { transform } = icon.style ?? {};
  return (
    <span ref={host} aria-hidden="true" style={{ display: "contents" }}>
      <IconSvg icon={still ? { ...icon, style: { transform } } : icon} />
    </span>
  );
}
