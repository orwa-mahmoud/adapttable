/**
 * The library's bar for a background refresh. The table loads this module at
 * its first refresh, so nothing else in the kit imports it.
 */
import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import { MatProgressBar } from "@angular/material/progress-bar";

/**
 * The bar over a table whose rows are loading again.
 *
 * @internal
 */
@Component({
  selector: "adapt-refresh-bar",
  imports: [MatProgressBar],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  template: `
    <mat-progress-bar
      mode="indeterminate"
      [attr.aria-label]="label()"
      class="adapt-material-refresh-indicator"
      data-adapttable-part="refresh-indicator"
    />
  `,
})
export class AdaptRefreshBar {
  /** What the bar says it is doing. */
  readonly label = input.required<string>();
}
