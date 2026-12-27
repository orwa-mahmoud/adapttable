import {
  AdaptFiltersControlHost,
  AdaptIcon,
  AdaptSlot,
} from "@adapttable/angular/adapter";
import { A11yModule } from "@angular/cdk/a11y";
import { NgTemplateOutlet } from "@angular/common";
import { ChangeDetectionStrategy, Component } from "@angular/core";

/**
 * The toolbar's Filters button, with the popover it opens.
 *
 * @internal
 */
@Component({
  selector: "adapt-filters-control",
  imports: [A11yModule, NgTemplateOutlet, AdaptIcon, AdaptSlot],
  templateUrl: "./filtersControl.html",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
})
export class AdaptFiltersControl<TRow> extends AdaptFiltersControlHost<TRow> {}
