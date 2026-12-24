import type { TableLabels } from "@adapttable/core";
import { ChangeDetectionStrategy, Component, input } from "@angular/core";

/**
 * The line that says a filter's choices did not load, where the filter is. The
 * reason goes to the development log, never to the reader. Draws nothing
 * without an error.
 *
 * @public
 */
@Component({
  selector: "adapt-filter-options-error",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  template: `
    @if (error() !== undefined) {
      <span
        role="status"
        data-adapttable-part="filter-options-error"
        style="display: block; min-width: 0; overflow-wrap: anywhere"
        >{{ labels()?.errorMessage }}</span
      >
    }
  `,
})
export class AdaptFilterOptionsError {
  /** Why the choices did not load; absent when they did. */
  readonly error = input<unknown>();
  /** Resolved labels. */
  readonly labels = input<Pick<TableLabels, "errorMessage">>();
}
