/**
 * Whether the header stays over a table that has no rows to draw.
 *
 * With filters in the header the reader is typing in it, so the field, its
 * popover and the focus outlive the rows a filter takes away: while nothing
 * matches, and while the request a keystroke started has answered nothing yet.
 */
import type { DataTable } from "@adapttable/angular";
import {
  type ChromeBodyRegion,
  chromeEmptyUnderHeader,
} from "@adapttable/core/binding";
import { computed, linkedSignal, type Signal } from "@angular/core";

import { replacesRows } from "../source/replacesRows";

/** What the table shows now. */
interface Shown {
  readonly body: ChromeBodyRegion;
  readonly emptyVariant: "noData" | "noResults";
  readonly isMobile: boolean;
  readonly failed: boolean;
  readonly rows: readonly unknown[];
}

/** What one state of the table leaves for the next one. */
interface HeaderState {
  /** The header stands over no rows. */
  readonly kept: boolean;
  /** The header is on screen, over rows or not. */
  readonly drawn: boolean;
  /** A search or a filter decided the rows on screen. */
  readonly narrowed: boolean;
  /** Rows have shown, or a request has ended. */
  readonly answered: boolean;
  readonly body: ChromeBodyRegion;
  readonly rows: readonly unknown[];
}

function nextHeader(now: Shown, before: HeaderState | undefined): HeaderState {
  const { body, rows } = now;
  // A filter just cleared still explains the rows until others replace them.
  const narrowed =
    now.emptyVariant === "noResults" ||
    (before?.narrowed === true && before.rows === rows);
  const answered =
    body === "desktop" ||
    body === "mobile" ||
    before?.answered === true ||
    (before?.body === "skeleton" && body !== "skeleton");
  const filteredAway =
    before?.drawn === true && (narrowed || before.narrowed || before.kept);
  const kept =
    !now.failed &&
    !now.isMobile &&
    (chromeEmptyUnderHeader({ ...now, headerFilters: true }) ||
      (body === "empty" && filteredAway) ||
      // A first load shows the skeleton alone, whatever its link filters.
      (body === "skeleton" && filteredAway && answered));
  return {
    kept,
    drawn: kept || (body === "desktop" && !now.failed),
    narrowed,
    answered,
    body,
    rows,
  };
}

/**
 * Follow whether a table with header filters keeps its header without rows.
 *
 * @param table - The table whose header holds the filters.
 * @returns Whether the header stands over no rows.
 */
export function keptHeader<TRow>(table: DataTable<TRow>): Signal<boolean> {
  const header = linkedSignal<Shown, HeaderState>({
    source: () => ({
      body: table.bodyRegion(),
      emptyVariant: table.emptyVariant(),
      isMobile: table.isMobile(),
      failed: replacesRows(table.errorState()),
      rows: table.source().rows,
    }),
    computation: (now, previous) => nextHeader(now, previous?.value),
  });
  return computed(() => header().kept);
}
