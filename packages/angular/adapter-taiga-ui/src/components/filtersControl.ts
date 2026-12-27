import {
  AdaptFiltersControlHost,
  AdaptIcon,
  AdaptSlot,
} from "@adapttable/angular/adapter";
import { NgTemplateOutlet } from "@angular/common";
import { ChangeDetectionStrategy, Component } from "@angular/core";
import { TuiBadgeNotification } from "@taiga-ui/kit";

import { TAIGA_CONTROLS } from "../taigaControls";

/**
 * The toolbar's Filters button, with the popover it opens.
 *
 * @internal
 */
@Component({
  selector: "adapt-filters-control",
  imports: [
    ...TAIGA_CONTROLS,
    TuiBadgeNotification,
    NgTemplateOutlet,
    AdaptIcon,
    AdaptSlot,
  ],
  templateUrl: "./filtersControl.html",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
})
export class AdaptFiltersControl<TRow> extends AdaptFiltersControlHost<TRow> {}
