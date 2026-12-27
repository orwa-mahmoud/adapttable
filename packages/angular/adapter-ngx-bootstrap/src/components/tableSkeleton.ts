// Generated from the ng-bootstrap kit's file by scripts/angular-bootstrap-shared.mjs. Edit that one.
/**
 * Loading skeleton for the table and the card list.
 *
 * The lines are Bootstrap placeholders and a card is a Bootstrap card. The
 * first column is wider than the last so a row still reads as a row.
 */
import type { TableLabels } from "@adapttable/angular";
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from "@angular/core";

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
  selector: "adapt-table-skeleton",
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    [data-adapttable-part="loading-cards"] {
      display: grid;
      gap: 12px;
    }
    [data-adapttable-part="loading-card"] {
      gap: 8px;
    }
  `,
  template: `
    <div
      class="placeholder-glow"
      aria-busy="true"
      aria-live="polite"
      data-ngx-bootstrap-part="loading"
      data-adapttable-part="loading"
    >
      @if (variant() === "table") {
        <table
          class="table table-hover align-middle"
          data-ngx-bootstrap-part="loading-table"
          data-adapttable-part="loading-table"
        >
          @if (hasHeader()) {
            <thead>
              <tr
                data-ngx-bootstrap-part="loading-header-row"
                data-adapttable-part="loading-header-row"
              >
                @for (column of columnKeys(); track column) {
                  <th
                    data-ngx-bootstrap-part="loading-header-cell"
                    data-adapttable-part="loading-header-cell"
                  >
                    <span
                      class="placeholder"
                      data-ngx-bootstrap-part="loading-line"
                      data-adapttable-part="loading-line"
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
                data-ngx-bootstrap-part="loading-row"
                data-adapttable-part="loading-row"
              >
                @for (column of columnKeys(); track column) {
                  <td
                    data-ngx-bootstrap-part="loading-cell"
                    data-adapttable-part="loading-cell"
                  >
                    <span
                      class="placeholder"
                      data-ngx-bootstrap-part="loading-line"
                      data-adapttable-part="loading-line"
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
          data-ngx-bootstrap-part="loading-cards"
          data-adapttable-part="loading-cards"
        >
          @for (row of rowKeys(); track row) {
            <div
              class="card card-body"
              data-ngx-bootstrap-part="loading-card"
              data-adapttable-part="loading-card"
            >
              @for (column of cardColumns(); track column) {
                <span
                  class="placeholder"
                  data-ngx-bootstrap-part="loading-line"
                  data-adapttable-part="loading-line"
                  [style.width]="lineWidth(column)"
                ></span>
              }
            </div>
          }
        </div>
      }
      <span class="visually-hidden">{{ labels().loading }}</span>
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
