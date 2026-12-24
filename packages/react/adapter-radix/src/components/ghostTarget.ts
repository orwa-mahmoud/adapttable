import type { CSSProperties } from "react";

/**
 * Radix's smallest ghost button as a 24 px target. The library pulls a ghost
 * button's padding back out of its room; this margin does the same for the
 * larger target, so the button takes the room of its glyph as before.
 */
const GHOST_TARGET: CSSProperties = {
  boxSizing: "border-box",
  minWidth: 24,
  minHeight: 24,
  margin: "calc((1em - max(24px, 1em + 2 * var(--space-1))) / 2)",
};

/** The style of a small ghost button; one given a size of its own keeps it. */
export function ghostTarget(style?: CSSProperties): CSSProperties {
  return style?.minWidth === undefined ? { ...GHOST_TARGET, ...style } : style;
}
