/**
 * What the automatic row window's suites share: a host table, the row count
 * it windows from, and the readers of what it drew.
 */
import {
  ADAPTTABLE_FEATURES,
  type AdaptTableFeature,
} from "@adapttable/angular";
import {
  DEFAULT_CARD_SIZE_PX,
  DEFAULT_ROW_SIZE_PX,
  firstWindow,
  VIRTUAL_OVERSCAN,
  WINDOW_ROW_THRESHOLDS,
} from "@adapttable/core/binding";
import {
  afterEveryRender,
  Component,
  ElementRef,
  inject,
  signal,
} from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";

import { cards } from "../../adapter-angular-unstyled/cards";
import { AdaptDataTable } from "../../adapter-angular-unstyled/src/dataTable";

/** One row of the host table. */
export interface WindowRow {
  readonly id: string;
  readonly team: string;
}

/** Rows a suite mounts: well past {@link WINDOW_FROM}. */
export const LONG = 200;

/** The row count the suites window from, in both layouts. */
export const WINDOW_FROM = 50;

/**
 * `count` rows with ids `"0"` to `count - 1`, all in one team.
 *
 * @param count - How many rows.
 */
export function windowRows(count: number): WindowRow[] {
  return Array.from({ length: count }, (_, index) => ({
    id: String(index),
    team: "A",
  }));
}

/**
 * Window Angular tables from {@link WINDOW_FROM} rows on desktops and phones.
 *
 * @returns A function that puts the measured counts back.
 */
export function windowLongTables(): () => void {
  const counts = WINDOW_ROW_THRESHOLDS.angular;
  const measured = { ...counts };
  counts.desktop = WINDOW_FROM;
  counts.mobile = WINDOW_FROM;
  return () => {
    for (const layout of ["desktop", "mobile"] as const) {
      const count = measured[layout];
      if (count === undefined) Reflect.deleteProperty(counts, layout);
      else counts[layout] = count;
    }
  };
}

/**
 * The rows and cards under `root`, in document order.
 *
 * @param root - The fixture's element, or the document.
 */
export function drawn(root: ParentNode): HTMLElement[] {
  return [
    ...root.querySelectorAll<HTMLElement>(
      '[data-adapttable-part="row"], [data-adapttable-part="card"]'
    ),
  ];
}

/**
 * The ids of the rows and cards under `root`, in document order.
 *
 * @param root - The fixture's element, or the document.
 */
export function drawnIds(root: ParentNode): string[] {
  return drawn(root).map((element) => element.dataset.rowId ?? "");
}

/**
 * The height of the spacer under `root`, or `undefined` when none is drawn.
 * A desktop spacer row is sized by its cell.
 *
 * @param root - The fixture's element, or the document.
 */
export function spacerHeight(root: ParentNode): number | undefined {
  const spacer = root.querySelector<HTMLElement>(
    '[data-adapttable-part="virtual-spacer"]'
  );
  if (spacer === null) return undefined;
  const sized =
    spacer.style.height === ""
      ? spacer.querySelector<HTMLElement>("td")
      : spacer;
  return Number.parseFloat(sized?.style.height ?? "");
}

/**
 * The first screenful core gives a list of `count` rows or cards.
 *
 * @param count - Rows in the list.
 * @param layout - Rows or cards.
 * @param viewport - The height to fill. Defaults to the browser window's.
 */
export function firstScreenful(
  count: number,
  layout: "desktop" | "mobile",
  viewport: number = globalThis.innerHeight
): { readonly ids: string[]; readonly spacer: number } {
  const size = layout === "mobile" ? DEFAULT_CARD_SIZE_PX : DEFAULT_ROW_SIZE_PX;
  const window = firstWindow({
    count,
    estimate: () => size,
    overscan: VIRTUAL_OVERSCAN,
    viewport,
  });
  return {
    ids: window.indices.map(String),
    spacer: window.paddingBottom,
  };
}

/**
 * A page holding one table over {@link LONG} rows, every one on one page, that
 * draws cards on a phone.
 */
@Component({
  providers: [{ provide: ADAPTTABLE_FEATURES, useFactory: cards, multi: true }],
  imports: [AdaptDataTable],
  template: `<adapt-data-table
    [data]="data()"
    [columns]="columns"
    [rowKey]="rowKey"
    [urlSync]="false"
    [forceMobile]="forceMobile()"
    [paginationMode]="paginationMode()"
    [defaults]="defaults"
    [maxHeight]="maxHeight()"
    [features]="features()"
  />`,
})
export class WindowHost {
  readonly data = signal<readonly WindowRow[]>(windowRows(LONG));
  readonly columns = [
    { key: "id", accessor: (row: WindowRow) => row.id },
    { key: "team", accessor: (row: WindowRow) => row.team },
  ];
  readonly rowKey = (row: WindowRow): string => row.id;
  readonly forceMobile = signal(false);
  readonly paginationMode = signal<"infinite" | "paged">("infinite");
  readonly defaults = { limit: LONG };
  readonly maxHeight = signal<number | undefined>(undefined);
  readonly features = signal<readonly AdaptTableFeature[]>([]);
  /** The most rows or cards the table held after any one render. */
  peak = 0;

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterEveryRender(() => {
      this.peak = Math.max(this.peak, drawn(host).length);
    });
  }
}

/**
 * Mount a {@link WindowHost}.
 *
 * @param configure - Set the host's inputs before its first render.
 */
export function mountWindowHost(
  configure?: (host: WindowHost) => void
): ComponentFixture<WindowHost> {
  const fixture = TestBed.createComponent(WindowHost);
  configure?.(fixture.componentInstance);
  document.body.append(fixture.nativeElement as HTMLElement);
  fixture.autoDetectChanges();
  return fixture;
}
