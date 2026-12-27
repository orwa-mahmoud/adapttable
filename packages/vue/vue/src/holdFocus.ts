/**
 * The keyboard after a press whose own button moves, turns off or leaves: an
 * undo with nothing before it, a row moved to the top, a row deleted. The
 * browser then gives the focus up to the document, and the next Tab starts
 * from the top of the page.
 *
 * The host may write in its own time, so the press is held until the focus is
 * lost and found again, or until the reader goes elsewhere.
 */
import { focusAfterRemoval } from "@adapttable/core/binding";

const part = (name: string): string => `[data-adapttable-part="${name}"]`;
const OFF = ':disabled,[aria-disabled="true"]';
/** Where a table's rows and controls are looked for. */
const TABLE = part("root");
const ANY = "input,button,select,textarea,[tabindex]";

/** Places a press may leave the focus at, as {@link rememberFocusUntilGone} takes them. */
export const NEAR = {
  retry: part("retry-button"),
  search: `${part("search-field")} input`,
  table: part("scroll-box"),
  toolbar: part("toolbar"),
} as const;

/** There is one focus on a page, so one press is held at a time. */
let release: (() => void) | undefined;

/** Whether `held` no longer has the focus, and nothing else does. */
function isLost(held: Element): boolean {
  const { activeElement, body } = held.ownerDocument;
  return (
    activeElement === null ||
    activeElement === body ||
    (activeElement === held && held.matches(OFF))
  );
}

/**
 * Give the focus back once a press lost it: to the pressed control while it
 * can take it, else to where `next` puts it.
 *
 * @param held - What held the focus as it was pressed.
 * @param next - Moves the focus on. False while there is nowhere to go yet.
 */
export function holdFocus(held: Element | null, next: () => boolean): void {
  release?.();
  if (!(held instanceof HTMLElement)) return;
  const page = held.ownerDocument;
  if (held === page.body) return;
  const elsewhere = (event: Event): void => {
    if (event.type === "pointerdown" || event.target !== held) stop();
  };
  const find = (): void => {
    if (!isLost(held)) return;
    if (held.isConnected && !held.matches(OFF)) held.focus();
    else if (next()) stop();
  };
  const observer = new MutationObserver(find);
  const stop = (): void => {
    observer.disconnect();
    page.removeEventListener("focusin", elsewhere, true);
    page.removeEventListener("pointerdown", elsewhere, true);
    release = undefined;
  };
  release = stop;
  observer.observe(page.body, {
    subtree: true,
    childList: true,
    attributeFilter: ["disabled", "aria-disabled"],
  });
  page.addEventListener("focusin", elsewhere, true);
  page.addEventListener("pointerdown", elsewhere, true);
}

/** Focus the first usable control of the selectors inside `root`. */
function focusIn(
  root: ParentNode | null | undefined,
  selectors: readonly string[]
): boolean {
  const [control = ANY, ...otherwise] = selectors;
  return focusAfterRemoval({
    root: root ?? null,
    control,
    index: 0,
    otherwise,
  });
}

/** Hold a press that may turn its button off for `other` beside it. */
export function holdFocusBeside(other: string): void {
  const held = document.activeElement;
  const table = held?.closest(TABLE);
  holdFocus(held, () => focusIn(table, [part(other)]));
}

/**
 * Remember a press that takes its whole view away, such as "Retry" or a bulk
 * action. A question asked first takes the focus, so the press is held by
 * calling the result. While the control only waits, turned off, the focus
 * comes back to it.
 *
 * @param places - Selectors to go to once it is gone, best first.
 */
export function rememberFocusUntilGone(places: readonly string[]): () => void {
  const held = document.activeElement;
  const table = held?.closest(TABLE);
  return () => {
    holdFocus(
      held,
      () => !held?.isConnected && focusIn(table, [...places, ANY])
    );
  };
}

const rowsOf = (table: Element | null): readonly Element[] => [
  ...(table?.querySelectorAll("[data-row-id]") ?? []),
];
const idOf = (row: Element | null | undefined) =>
  row?.getAttribute("data-row-id");

/**
 * Hold a press on a control of a row that the press may move.
 *
 * @param controls - The parts of the row to go to when it turns off.
 */
export function holdRowFocus(controls: readonly string[]): void {
  const held = document.activeElement;
  const id = idOf(held?.closest("[data-row-id]"));
  const table = held?.closest(TABLE) ?? null;
  holdFocus(held, () => {
    const row = rowsOf(table).find((candidate) => idOf(candidate) === id);
    return row !== undefined && focusIn(row, controls.map(part));
  });
}

const ACTION = part("action-button");

/**
 * Remember which action of which row was pressed. Its question may take the
 * focus first, so the press is held by calling the result as the action runs.
 *
 * @returns Holds the press: the focus stays on the action, else goes to the
 *   same action of the row now in its place.
 */
export function rememberRowAction(): () => void {
  const held = document.activeElement;
  const pressed = held?.closest(ACTION);
  const row = pressed?.closest("[data-row-id]") ?? null;
  const table = row?.closest(TABLE) ?? null;
  if (!row || !pressed) return () => undefined;
  const id = idOf(row);
  const rowIndex = rowsOf(table).indexOf(row);
  const index = [...row.querySelectorAll(ACTION)].indexOf(pressed);
  return () => {
    holdFocus(held, () => {
      // Turned off, but there: the host is still at work.
      if (held?.isConnected) return false;
      const rows = rowsOf(table);
      const place =
        rows.find((candidate) => idOf(candidate) === id) ??
        rows[Math.min(rowIndex, rows.length - 1)];
      return focusAfterRemoval({
        root: place ?? table,
        control: ACTION,
        index,
        otherwise: [part("row-actions-trigger"), ANY],
      });
    });
  };
}
