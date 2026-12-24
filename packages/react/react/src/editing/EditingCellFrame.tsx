import {
  type CSSProperties,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  useLayoutEffect,
} from "react";

import { useRowFocus } from "../overlays/keepFocusNear";

const FRAME: CSSProperties = { display: "grid", minWidth: 0 };

// The idle cell keeps its size while the editor is open: it is still laid out,
// so the column and the row measure the same content they did a moment ago,
// and it is neither seen, heard nor reachable. A block container, as the table
// cell is, so the idle control sits in the same line box it does in the cell.
const HOLD: CSSProperties = {
  display: "flow-root",
  gridRow: "1",
  gridColumn: "1",
  visibility: "hidden",
  opacity: 0,
  pointerEvents: "none",
};

// The editor fills the space the display holds and adds no width of its own,
// so opening it never reflows the column.
const LAYER: CSSProperties = {
  gridRow: "1",
  gridColumn: "1",
  alignSelf: "center",
  minWidth: 0,
  contain: "inline-size",
};

/** How long a second press still belongs to the gesture that opened the editor. */
const OPENING_GESTURE_MS = 500;

const openedAt = new WeakMap<Element, number>();

/**
 * Mount the editor's layer: note when it opened, and let it reach into its
 * table cell's block padding, so an editor taller than one line of text still
 * fits the row it opened in. The row grows only when the editor is taller than
 * the whole cell.
 */
function mountLayer(layer: HTMLElement | null): void {
  if (!layer) return;
  openedAt.set(layer, performance.now());
  const cell = layer.closest("td, th");
  if (!cell) return;
  const padding = getComputedStyle(cell);
  layer.style.marginTop = `-${padding.paddingTop}`;
  layer.style.marginBottom = `-${padding.paddingBottom}`;
}

/**
 * The rest of a double-click whose first press opened the editor does not
 * reach it: a second press would tick the checkbox or toggle the list the
 * reader only meant to open.
 */
function holdOpeningPress(event: MouseEvent<HTMLElement>): void {
  const opened = openedAt.get(event.currentTarget);
  if (
    opened !== undefined &&
    performance.now() - opened < OPENING_GESTURE_MS &&
    event.detail > 1
  ) {
    event.preventDefault();
    event.stopPropagation();
  }
}

/**
 * The cell's geometry while an editor replaces its display.
 *
 * @param props - The idle display, the editor with its messages, and whether
 *   it is a field of a row's form, whose focus stays in the row at the end.
 * @returns The two layers in one grid cell.
 */
export function EditingCellFrame(
  props: Readonly<{
    display: ReactNode;
    children: ReactNode;
    inRowForm?: boolean;
  }>
): ReactElement {
  const {
    ref: layer,
    onFocus,
    onBlur,
  } = useRowFocus<HTMLSpanElement>(props.inRowForm === true);
  useLayoutEffect(() => {
    mountLayer(layer.current);
  }, [layer]);
  return (
    <span style={FRAME}>
      <span aria-hidden="true" style={HOLD}>
        {props.display}
      </span>
      <span
        ref={layer}
        onFocus={onFocus}
        onBlur={onBlur}
        style={LAYER}
        onMouseDownCapture={holdOpeningPress}
        onClickCapture={holdOpeningPress}
      >
        {props.children}
      </span>
    </span>
  );
}
