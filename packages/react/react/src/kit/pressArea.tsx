import type { CSSProperties, ReactElement, ReactNode } from "react";

import { POINTER_PX } from "./mobileTarget";

const GLYPH: CSSProperties = { position: "relative", display: "inline-flex" };

/** Reaches out of the glyph on each side until the area is a whole target. */
const area = (): CSSProperties => ({
  position: "absolute",
  inset: `min(0px, calc((100% - ${String(POINTER_PX)}px) / 2))`,
});

/**
 * A button's glyph with a press area of at least 24 px centred on it, for a
 * button its library or its host draws smaller. The area belongs to the glyph,
 * so the button takes the room it always took and every style of it stays the
 * host's. A button that clips what overflows it clips the area too.
 *
 * @public
 */
export function PressArea({
  children,
}: Readonly<{ children: ReactNode }>): ReactElement {
  return (
    <span style={GLYPH}>
      {children}
      <span aria-hidden="true" style={area()} />
    </span>
  );
}
