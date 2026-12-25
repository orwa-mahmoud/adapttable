// Generated from the ng-bootstrap kit's file by scripts/angular-bootstrap-shared.mjs. Edit that one.
import {
  AdaptFiltersControlHost,
  AdaptIcon,
  AdaptSlot,
} from "@adapttable/angular/adapter";
import { NgTemplateOutlet } from "@angular/common";
import { ChangeDetectionStrategy, Component } from "@angular/core";

/**
 * The toolbar's Filters button, with the popover it opens.
 *
 * @internal
 */
@Component({
  selector: "adapt-filters-control",
  imports: [NgTemplateOutlet, AdaptIcon, AdaptSlot],
  templateUrl: "./filtersControl.html",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
})
export class AdaptFiltersControl<TRow> extends AdaptFiltersControlHost<TRow> {}
