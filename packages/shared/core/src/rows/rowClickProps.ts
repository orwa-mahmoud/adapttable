import { TABLE_ROOT } from "../layout/ownElements";

/**
 * Handlers + affordance for an activatable (clickable) row.
 *
 * @public
 */
export interface RowClickProps {
  /** Called when pressed. */
  onClick: (event: MouseEvent & { currentTarget: HTMLElement }) => void;
  /** Handles the keys this control owns. */
  onKeyDown: (event: KeyboardEvent & { currentTarget: HTMLElement }) => void;
  /**
   * Roving tab stop: the first row is the list's single Tab entry point;
   * the rest are reached with the arrow keys (which move the stop
   * along). Without a known index every row stays tabbable.
   */
  tabIndex: 0 | -1;
  /** Marks the element as an arrow-key navigation stop among its siblings. */
  "data-adapttable-row": "";
  /** Inline style for the element. */
  style: { cursor: "pointer" };
}

/**
 * What a click or a key belongs to before it belongs to the row around it: a
 * control, or a popup a cell opened.
 */
const CONTROLS =
  "button,a,input,select,textarea,label,summary,dialog," +
  "[contenteditable]:not([contenteditable=false])," +
  "[role=button],[role=checkbox],[role=switch],[role=combobox]," +
  "[role=option],[role=menuitem],[role=menu],[role=listbox]," +
  "[role=dialog],[role=alertdialog]";

/**
 * True when the event started on an interactive child (button, link, input,
 * checkbox, disclosure, …) or in a panel a cell opened, whose own behaviour
 * must win over the row activation — a click on the row-actions button, the
 * selection checkbox or a popover's text is never a navigation.
 */
export function fromInteractiveChild(
  target: EventTarget | null,
  row?: Element
): boolean {
  if (!(target instanceof Element)) return false;
  const control = target.closest(CONTROLS);
  if (!row) return control !== null;
  // An event from elsewhere on the page came out of a popup a cell opened. A
  // target the click itself took off the page has no place to tell by.
  if (!row.contains(target)) return target.isConnected || control !== null;
  // A table nested in the row has rows of its own to press.
  if (target.closest(TABLE_ROOT) !== row.closest(TABLE_ROOT)) return true;
  // The row may be an option of a list itself, or sit in a dialog or in a
  // document that is being edited.
  return control !== null && control !== row && row.contains(control);
}

/** The stops among an element's siblings, in reading order. */
function rowStops(parent: Element): HTMLElement[] {
  return [...parent.children].filter(
    (el): el is HTMLElement =>
      el instanceof HTMLElement && "adapttableRow" in el.dataset
  );
}

/**
 * The stop drawn on the line before or after, nearest this one's own place.
 *
 * Table rows share one edge, so they move by one. Cards laid out several to a
 * line move to the card above or below, whatever the reading direction, and
 * to the nearest one when that line is shorter.
 */
function stopOnNextLine(
  stops: readonly HTMLElement[],
  from: number,
  step: -1 | 1
): HTMLElement | undefined {
  const current = stops[from];
  if (!current) return undefined;
  const here = current.getBoundingClientRect();
  // Without a layout (a test DOM), the next line is the next stop.
  if (here.height === 0) return stops[from + step];
  const top = Math.round(here.top);
  let best: HTMLElement | undefined;
  let line = 0;
  let distance = Infinity;
  for (let at = from + step; at >= 0 && at < stops.length; at += step) {
    const stop = stops[at];
    if (!stop) break;
    const rect = stop.getBoundingClientRect();
    const stopTop = Math.round(rect.top);
    if (stopTop === top) continue;
    if (best === undefined) line = stopTop;
    else if (stopTop !== line) break;
    const away = Math.abs(rect.left - here.left);
    if (away < distance) {
      best = stop;
      distance = away;
    }
  }
  return best;
}

/** Whether the stop is a table's row rather than a card. */
function isTableRow(stop: HTMLElement): boolean {
  return (
    stop instanceof HTMLTableRowElement || stop.getAttribute("role") === "row"
  );
}

/**
 * The stop an arrow key moves to from `current`, among its siblings (any
 * element carrying the `data-adapttable-row` stop marker under the same
 * parent, `<tr>`s in a tbody and cards in a list alike). No wrap-around: the
 * edges are a natural stop, matching native listbox behaviour.
 *
 * Up and Down follow the screen. Left and Right step one card in reading
 * order, swapped in a right-to-left list; a table leaves both keys alone,
 * because it scrolls sideways with them.
 */
function arrowRowStop(
  current: HTMLElement,
  key: string
): HTMLElement | undefined {
  const parent = current.parentElement;
  if (!parent) return undefined;
  const stops = rowStops(parent);
  const from = stops.indexOf(current);
  if (from < 0) return undefined;
  if (key === "ArrowDown") return stopOnNextLine(stops, from, 1);
  if (key === "ArrowUp") return stopOnNextLine(stops, from, -1);
  if (isTableRow(current)) return undefined;
  const forward =
    (key === "ArrowRight") !== (getComputedStyle(parent).direction === "rtl");
  return stops[from + (forward ? 1 : -1)];
}

/**
 * Move focus to another stop. The tab stop roves with it, so Tab leaves the
 * list from the current row and re-enters where the user left off.
 */
function focusRowStop(current: HTMLElement, next: HTMLElement): void {
  current.tabIndex = -1;
  next.tabIndex = 0;
  next.focus();
}

/**
 * Build the row-activation props for `onRowClick`: a guarded click handler
 * (interactive children keep their own behaviour), Enter/Space activation
 * when the row itself has focus, arrow-key roving focus (and tab stop) across
 * the sibling rows, and the pointer cursor. Up and Down follow the screen;
 * Left and Right step through cards and leave a table's rows alone. Returns
 * `undefined` when no handler is configured, so adapters can spread the
 * result unconditionally.
 *
 * @typeParam TRow - The row type.
 * @param row - The row this element renders.
 * @param onRowClick - The caller's activation handler, if any.
 * @param index - The row's index in the rendered list. When given, only
 *   row 0 is a Tab stop (roving tabindex); omit it and every row stays
 *   tabbable.
 *
 * @public
 */
export function rowClickProps<TRow>(
  row: TRow,
  onRowClick: ((row: TRow) => void) | undefined,
  index?: number
): RowClickProps | undefined {
  if (!onRowClick) return undefined;
  return {
    tabIndex: index === undefined || index === 0 ? 0 : -1,
    "data-adapttable-row": "",
    onClick: (event) => {
      if (!fromInteractiveChild(event.target, event.currentTarget)) {
        onRowClick(row);
      }
    },
    onKeyDown: (event) => {
      if (event.target !== event.currentTarget) return;
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        onRowClick(row);
        return;
      }
      // Alt+Left is Back and Cmd+Down is the end of the page: the browser's.
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (!event.key.startsWith("Arrow")) return;
      const next = arrowRowStop(event.currentTarget, event.key);
      // Up and Down never scroll the page from a row, at either end too.
      if (next || event.key === "ArrowDown" || event.key === "ArrowUp")
        event.preventDefault();
      if (next) focusRowStop(event.currentTarget, next);
    },
    style: { cursor: "pointer" },
  };
}
