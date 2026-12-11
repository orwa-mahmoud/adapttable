import { type AdaptTableFeature, extendFeature, type SelectionStats, type TableLabels } from "@adapttable/angular";
import { slotRender } from "@adapttable/angular/adapter";
import {
  AdaptStatusBarChrome,
  type FeatureNotice,
  STATUS_BAR,
  type StatusBarSlots,
} from "@adapttable/angular/adapter";
import { statusBar as bindingStatusBar } from "@adapttable/angular/features";
import { ɵTAIGA_CONTROLS as TAIGA_CONTROLS } from "@adapttable/taiga-ui";
import { ChangeDetectionStrategy, Component, input } from "@angular/core";

import { AdaptSelectionStatsBar, AdaptStatusBar } from "./bar";

/**
 * The status bar — `@adapttable/taiga-ui/status-bar`.
 *
 * @packageDocumentation
 */

export { AdaptSelectionStatsBar, AdaptStatusBar };

const SLOTS: StatusBarSlots = {
  Bar: AdaptStatusBar,
  stats: { Stats: AdaptSelectionStatsBar },
};

/**
 * The live strip: the chrome, filled with the native bar and figures.
 */
@Component({
  selector: "adapt-status-bar-live",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [...TAIGA_CONTROLS, AdaptStatusBarChrome],
  template: `
    <adapt-status-bar-chrome
      [enabled]="props().enabled"
      [shown]="props().shown"
      [page]="props().page"
      [limit]="props().limit"
      [total]="props().total"
      [selected]="props().selected"
      [stats]="props().stats"
      [labels]="props().labels"
      [locale]="props().locale"
      [className]="props().className"
      [notices]="props().notices"
      [slots]="slots"
    />
  `,
})
export class AdaptStatusBarLive {
  /** The table's status props, without the kit's slots. */
  readonly props = input.required<{
    readonly enabled: boolean;
    readonly shown: number;
    readonly page?: number;
    readonly limit?: number;
    readonly total?: number;
    readonly selected: number;
    readonly stats: SelectionStats | null;
    readonly labels?: TableLabels;
    readonly locale?: string;
    readonly className?: string;
    readonly notices?: readonly FeatureNotice[];
  }>();
  /** The kit's strip and selection figures. */
  readonly slots = SLOTS;
}

/**
 * A footer strip of row, page and selection figures.
 *
 * @returns The feature.
 *
 * @public
 */
export function statusBar(): AdaptTableFeature {
  return extendFeature(bindingStatusBar(), [
    slotRender(STATUS_BAR, () => AdaptStatusBarLive),
  ]);
}
