import { type TableLabels } from "@adapttable/angular";
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from "@angular/core";

import { TAIGA_CONTROLS } from "../taigaControls";

/**
 * Loading skeleton for the table and the card list.
 *
 * Semantic placeholders only: a kit that ships styles paints the lines. The
 * first column is wider than the last so a row still reads as a row.
 */

/** Width of one placeholder line: wide, narrow, or the middle. */
function loadingLineWidth(column: number, total: number): string {
  if (column === 0) return "70%";
  if (column === total - 1) return "42%";
  return "55%";
}

/**
 * The skeleton a table shows on its first load, as a table or as cards.
 *
 * @public
 */
@Component({
  imports: [...TAIGA_CONTROLS],
  selector: "adapt-table-skeleton",
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    [data-adapttable-part="loading-table"] {
      width: 100%;
      table-layout: fixed;
      border-collapse: collapse;
    }
    :where([data-adapttable-part="loading-header-cell"]),
    :where([data-adapttable-part="loading-cell"]) {
      padding: 12px 16px;
    }
    [data-adapttable-part="loading-cards"] {
      display: grid;
      gap: 12px;
      padding: 12px;
    }
    [data-adapttable-part="loading-card"] {
      display: grid;
      gap: 8px;
      padding: 16px;
      border: 1px solid color-mix(in srgb, currentColor 12%, transparent);
      border-radius: 8px;
    }
    [data-adapttable-part="loading-line"] {
      display: block;
      height: 12px;
      border-radius: 4px;
      background: color-mix(in srgb, currentColor 14%, transparent);
    }
  `,
  template: `
    <div
      aria-busy="true"
      aria-live="polite"
      data-taiga-part="loading"
      data-adapttable-part="loading"
    >
      @if (variant() === "table") {
        <table
          data-taiga-part="loading-table"
          data-adapttable-part="loading-table"
        >
          @if (hasHeader()) {
            <thead>
              <tr
                data-taiga-part="loading-header-row"
                data-adapttable-part="loading-header-row"
              >
                @for (column of columnKeys(); track column) {
                  <th
                    data-taiga-part="loading-header-cell"
                    data-adapttable-part="loading-header-cell"
                  >
                    <span
                      data-taiga-part="loading-line"
                      data-adapttable-part="loading-line"
                      [tuiSkeleton]="true"
                      style="display: block; block-size: 1rem"
                      [style.width]="lineWidth(column)"
                    ></span>
                  </th>
                }
              </tr>
            </thead>
          }
          <tbody>
            @for (row of rowKeys(); track row) {
              <tr
                data-taiga-part="loading-row"
                data-adapttable-part="loading-row"
              >
                @for (column of columnKeys(); track column) {
                  <td
                    data-taiga-part="loading-cell"
                    data-adapttable-part="loading-cell"
                  >
                    <span
                      data-taiga-part="loading-line"
                      data-adapttable-part="loading-line"
                      [tuiSkeleton]="true"
                      style="display: block; block-size: 1rem"
                      [style.width]="lineWidth(column)"
                    ></span>
                  </td>
                }
              </tr>
            }
          </tbody>
        </table>
      } @else {
        <div
          data-taiga-part="loading-cards"
          data-adapttable-part="loading-cards"
        >
          @for (row of rowKeys(); track row) {
            <div
              data-taiga-part="loading-card"
              data-adapttable-part="loading-card"
            >
              @for (column of cardColumns(); track column) {
                <span
                  data-taiga-part="loading-line"
                  data-adapttable-part="loading-line"
                  [tuiSkeleton]="true"
                  style="display: block; block-size: 1rem"
                  [style.width]="lineWidth(column)"
                ></span>
              }
            </div>
          }
        </div>
      }
      <span
        style="position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0"
        >{{ labels().loading }}</span
      >
    </div>
  `,
})
export class AdaptTableSkeleton {
  /** How many placeholder rows to draw. */
  readonly rows = input.required<number>();
  /** How many data columns the table has. */
  readonly columns = input.required<number>();
  /** A table, or the phone card list. */
  readonly variant = input.required<"table" | "cards">();
  /** Labels, for the visually hidden loading sentence. */
  readonly labels = input.required<Required<TableLabels>>();
  /** Whether the skeleton draws a header row; not under the table's own. */
  readonly hasHeader = input(true);
  /** Whether the actions column is drawn, so the skeleton matches it. */
  readonly hasActions = input(false);

  /** One key per skeleton column, actions included. @internal */
  protected readonly columnKeys = computed(() => {
    const count = Math.max(this.columns(), 1) + (this.hasActions() ? 1 : 0);
    return Array.from({ length: count }, (_, index) => index);
  });

  /** One key per skeleton row. @internal */
  protected readonly rowKeys = computed(() =>
    Array.from({ length: this.rows() }, (_, index) => index)
  );

  /** The first few columns a card shows. @internal */
  protected readonly cardColumns = computed(() =>
    this.columnKeys().slice(0, Math.min(4, this.columnKeys().length))
  );

  /** The placeholder's width for a column. @internal */
  protected lineWidth(column: number): string {
    return loadingLineWidth(column, this.columnKeys().length);
  }
}
