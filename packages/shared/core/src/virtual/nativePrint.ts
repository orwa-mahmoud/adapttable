const PRINT_BOX_ATTRIBUTE = "data-adapttable-print-expanded";
const PRINT_STYLE_ID = "adapttable-native-print";
const WINDOWED_ROW =
  '[data-row-id][data-adapttable-part="row"],[data-row-id][data-adapttable-part="card"]';

interface ScrollAnchor {
  readonly key: string;
  readonly offset: number;
}

function scrollAnchor(box: HTMLElement): ScrollAnchor | undefined {
  const top = box.getBoundingClientRect().top;
  for (const row of box.querySelectorAll<HTMLElement>(WINDOWED_ROW)) {
    const bounds = row.getBoundingClientRect();
    const key = row.dataset.rowId;
    if (key !== undefined && bounds.bottom > top)
      return { key, offset: bounds.top - top };
  }
}

function restoreRowAnchor(box: HTMLElement, anchor: ScrollAnchor): void {
  for (const row of box.querySelectorAll<HTMLElement>(WINDOWED_ROW)) {
    if (row.dataset.rowId !== anchor.key) continue;
    box.scrollTop +=
      row.getBoundingClientRect().top -
      box.getBoundingClientRect().top -
      anchor.offset;
    return;
  }
}

function ensurePrintBoxStyle(document: Document): void {
  if (document.getElementById(PRINT_STYLE_ID)) return;
  const stylesheet = document.createElement("style");
  stylesheet.id = PRINT_STYLE_ID;
  stylesheet.media = "print";
  stylesheet.textContent = `[${PRINT_BOX_ATTRIBUTE}]{max-height:none!important;overflow:visible!important}`;
  document.head.appendChild(stylesheet);
}

/**
 * Expand a virtualized table and its scroll box during native printing.
 *
 * @param owner - The table's window.
 * @param scrollBox - The desktop or mobile scroll container.
 * @param setPrinting - Switch the body between its screen and print layouts.
 * @returns A function that removes both print listeners.
 *
 * @internal
 */
export function observeTablePrint(
  owner: Window,
  scrollBox: () => HTMLElement | null,
  setPrinting: (printing: boolean) => void
): () => void {
  let printing = false;
  let restoreScroll: (() => void) | undefined;
  let expandedBox: HTMLElement | null = null;
  let frame: number | undefined;

  const onBeforePrint = (): void => {
    if (printing) return;
    if (frame !== undefined) owner.cancelAnimationFrame(frame);
    printing = true;
    expandedBox = scrollBox();
    if (expandedBox) {
      const box = expandedBox;
      ensurePrintBoxStyle(box.ownerDocument);
      const { scrollTop, scrollLeft } = box;
      const anchor = scrollAnchor(box);
      restoreScroll = () => {
        const activeBox = scrollBox();
        if (!activeBox) return;
        activeBox.scrollTop = scrollTop;
        activeBox.scrollLeft = scrollLeft;
        if (!anchor) return;
        // Restoring the offset mounts the nearby rows. Variable-height
        // measurement can move their positions as the window settles.
        frame = owner.requestAnimationFrame(() => {
          frame = undefined;
          restoreRowAnchor(activeBox, anchor);
        });
      };
      box.setAttribute(PRINT_BOX_ATTRIBUTE, "");
    }
    setPrinting(true);
  };
  const onAfterPrint = (): void => {
    if (!printing) return;
    printing = false;
    expandedBox?.removeAttribute(PRINT_BOX_ATTRIBUTE);
    expandedBox = null;
    setPrinting(false);
    if (restoreScroll) {
      const restore = restoreScroll;
      frame = owner.requestAnimationFrame(() => {
        frame = undefined;
        restore();
      });
      restoreScroll = undefined;
    }
  };
  owner.addEventListener("beforeprint", onBeforePrint);
  owner.addEventListener("afterprint", onAfterPrint);
  return () => {
    owner.removeEventListener("beforeprint", onBeforePrint);
    owner.removeEventListener("afterprint", onAfterPrint);
    expandedBox?.removeAttribute(PRINT_BOX_ATTRIBUTE);
    if (frame !== undefined) owner.cancelAnimationFrame(frame);
  };
}
