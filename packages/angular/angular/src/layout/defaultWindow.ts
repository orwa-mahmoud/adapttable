/**
 * The automatic row window: when a table takes it, and its code on demand.
 *
 * A table at or above the measured row count for its layout windows without
 * the host composing `virtualize()`. The window's code is a chunk of its
 * own, requested once such a table is in the browser, so a plain table's
 * first load does not hold it. A failed request is not repeated in the same
 * document.
 */
import type { AdaptTableFeature } from "@adapttable/angular";
import { reportFailure, windowByDefault } from "@adapttable/core/binding";

/** What the shell reads from the live source and the published models. */
export interface WindowFacts {
  /** Rows the body would mount if it drew every one. */
  readonly rowCount: number;
  /** The table draws cards. */
  readonly mobile: boolean;
  /** A grouping model is published. */
  readonly grouped: boolean;
  /** A tree model is published. */
  readonly tree: boolean;
  /** The source holds the full filtered set. */
  readonly fullDataset: boolean;
  /** The source pages its rows. */
  readonly paged: boolean;
}

/**
 * How the body draws until the automatic window has a slice: the first
 * screenful over a spacer, or every row.
 */
export type AwaitedWindow = "screenful" | "every";

/**
 * Whether Angular created a table in the browser, rather than the table
 * adopting the server's markup. A hydrating component's element already
 * holds that markup when the component is constructed; one created in the
 * browser is still empty.
 *
 * @param browser - The platform is a browser.
 * @param host - The table's own element, as its constructor finds it.
 */
export function createdInBrowser(browser: boolean, host: Element): boolean {
  return browser && !host.hasChildNodes();
}

/**
 * Whether a table whose host made no `virtualize` choice windows.
 *
 * @param facts - The live source and models.
 */
export function wantsDefaultWindow(facts: WindowFacts): boolean {
  return windowByDefault({
    binding: "angular",
    layout: facts.mobile ? "mobile" : "desktop",
    rowCount: facts.rowCount,
    paged: facts.paged,
    grouped: facts.grouped,
    tree: facts.tree,
    fullDataset: facts.fullDataset,
  });
}

let windowRequest: Promise<AdaptTableFeature | undefined> | undefined;

/**
 * The window feature, requested once per document.
 *
 * @returns The feature, or `undefined` when its chunk did not load.
 */
export function loadDefaultWindow(): Promise<AdaptTableFeature | undefined> {
  windowRequest ??= import("./windowLoader")
    .then((mod) => mod.virtualize())
    .catch((error: unknown) => {
      reportFailure(
        "the row window did not load, so long tables draw every row; reload the page to try again",
        error
      );
      return undefined;
    });
  return windowRequest;
}

/**
 * Tell a table that a print starts or ends while its window's code is still
 * on the way, so the print holds every row.
 *
 * @param owner - The table's window.
 * @param setPrinting - Switch the body between its screen and print layouts.
 * @returns A function that removes both listeners and ends a print it began.
 */
export function observeAwaitedPrint(
  owner: Window,
  setPrinting: (printing: boolean) => void
): () => void {
  let printing = false;
  const onBeforePrint = (): void => {
    if (printing) return;
    printing = true;
    setPrinting(true);
  };
  const onAfterPrint = (): void => {
    if (!printing) return;
    printing = false;
    setPrinting(false);
  };
  owner.addEventListener("beforeprint", onBeforePrint);
  owner.addEventListener("afterprint", onAfterPrint);
  return () => {
    owner.removeEventListener("beforeprint", onBeforePrint);
    owner.removeEventListener("afterprint", onAfterPrint);
    onAfterPrint();
  };
}
