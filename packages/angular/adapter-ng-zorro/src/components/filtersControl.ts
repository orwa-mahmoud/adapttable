import {
  AdaptFiltersControlHost,
  AdaptIcon,
  AdaptSlot,
} from "@adapttable/angular/adapter";
import { NgTemplateOutlet } from "@angular/common";
import { ChangeDetectionStrategy, Component } from "@angular/core";
import { NzBadgeModule } from "ng-zorro-antd/badge";
import { NzButtonModule } from "ng-zorro-antd/button";

/**
 * The toolbar's Filters button, with the popover it opens.
 *
 * @internal
 */
@Component({
  selector: "adapt-filters-control",
  imports: [
    NzBadgeModule,
    NzButtonModule,
    NgTemplateOutlet,
    AdaptIcon,
    AdaptSlot,
  ],
  templateUrl: "./filtersControl.html",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
})
export class AdaptFiltersControl<TRow> extends AdaptFiltersControlHost<TRow> {}
