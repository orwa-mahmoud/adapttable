/**
 * The library's bar for a background refresh. The table loads this module at
 * its first refresh, so nothing else in the kit imports it.
 */
import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import { TuiProgressBar } from "@taiga-ui/kit/components/progress";

/**
 * The bar over a table whose rows are loading again.
 *
 * @internal
 */
@Component({
  selector: "adapt-refresh-bar",
  imports: [TuiProgressBar],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  template: `
    <progress
      tuiProgressBar
      size="s"
      [attr.aria-label]="label()"
      data-taiga-part="refresh-indicator"
      data-adapttable-part="refresh-indicator"
    ></progress>
  `,
})
export class AdaptRefreshBar {
  /** What the bar says it is doing. */
  readonly label = input.required<string>();
}
