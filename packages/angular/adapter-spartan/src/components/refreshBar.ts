/**
 * The library's bar for a background refresh. The table loads this module at
 * its first refresh, so nothing else in the kit imports it.
 */
import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import { BrnProgress, BrnProgressIndicator } from "@spartan-ng/brain/progress";

/**
 * The bar over a table whose rows are loading again.
 *
 * @internal
 */
@Component({
  selector: "adapt-refresh-bar",
  imports: [BrnProgress, BrnProgressIndicator],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  template: `
    <brn-progress
      class="at-spartan-progress"
      data-slot="progress"
      [attr.aria-label]="label()"
      data-spartan-part="refresh-indicator"
      data-adapttable-part="refresh-indicator"
    >
      <brn-progress-indicator
        class="at-spartan-progress-indicator"
        data-slot="progress-indicator"
      />
    </brn-progress>
  `,
})
export class AdaptRefreshBar {
  /** What the bar says it is doing. */
  readonly label = input.required<string>();
}
