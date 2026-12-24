/** Whether a table's header outlives its rows, from one drawing to the next. */
import {
  chromeEmptyUnderHeader,
  type ChromeBodyRegion,
} from "@adapttable/core/binding";

/** What a drawing leaves for the next one to decide by. */
export interface HeaderStand {
  /** The header is drawn, with rows or without. */
  readonly shown: boolean;
  /** The header is drawn without rows. */
  readonly alone: boolean;
  /** A search or a filter narrowed the rows. */
  readonly narrowed: boolean;
  /** Rows were being asked for. */
  readonly waiting: boolean;
  /** Rows have shown or a request has ended, so the first load is over. */
  readonly answered: boolean;
}

/** What the table is about to draw. */
export interface HeaderStandInput {
  readonly body: ChromeBodyRegion;
  readonly emptyVariant: "noData" | "noResults";
  /** Whether the header holds the columns' filters. */
  readonly headerFilters: boolean;
  readonly isMobile: boolean;
  /** Whether rows are being asked for, for the first time or again. */
  readonly waiting: boolean;
  /** Whether loading failed, which draws the error alone. */
  readonly failed: boolean;
}

/**
 * Whether the header stands, and whether it stands without rows: when a search
 * or filter matched nothing, and through the request that follows one. The
 * reader is typing in that header, and a source may drop its rows with every
 * request, or lose the filter while its rows are still away. The first load
 * has no header to keep.
 *
 * @param previous - What the last drawing left, if there was one.
 * @param input - What the table is about to draw.
 * @returns The state this drawing leaves.
 */
export function nextHeaderStand(
  previous: HeaderStand | undefined,
  input: HeaderStandInput
): HeaderStand {
  const { body, waiting } = input;
  const narrowed = input.emptyVariant === "noResults";
  const answered =
    previous?.answered === true ||
    body === "desktop" ||
    (previous?.waiting === true && !waiting);
  const withheld = !input.headerFilters || input.isMobile || input.failed;
  const kept =
    previous?.shown === true &&
    (narrowed || previous.narrowed || previous.alone) &&
    (body !== "skeleton" || previous.answered);
  const alone =
    !withheld && body !== "desktop" && (chromeEmptyUnderHeader(input) || kept);
  return {
    shown: !withheld && (body === "desktop" || alone),
    alone,
    narrowed,
    waiting,
    answered,
  };
}
