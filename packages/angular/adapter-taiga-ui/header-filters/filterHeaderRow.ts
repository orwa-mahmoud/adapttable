/**
 * The compact header filters a host can place itself: one control, and the row
 * under the column headers.
 */
import {
  AdaptFilterHeaderChrome,
  AdaptFilterHeaderControlChrome,
  AdaptFilterHeaderControlModel,
  AdaptFilterHeaderRowModel,
} from "@adapttable/angular/adapter";
import { ɵTAIGA_CONTROLS as TAIGA_CONTROLS } from "@adapttable/taiga-ui";
import { ChangeDetectionStrategy, Component } from "@angular/core";

import { FILTER_HEADER_SLOTS } from "./headerFilterControls";

/**
 * One compact header filter, drawn with this kit's native controls.
 *
 * @public
 */
@Component({
  selector: "adapt-filter-header-control",
  imports: [...TAIGA_CONTROLS, AdaptFilterHeaderControlChrome],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <adapt-filter-header-control-chrome
      [def]="def()"
      [source]="source()"
      [labels]="labels()"
      [className]="className()"
      [registry]="registry()"
      [slots]="slots"
    />
  `,
})
export class AdaptFilterHeaderControl<
  TRow,
> extends AdaptFilterHeaderControlModel<TRow> {
  /** This kit's native controls. */
  protected readonly slots = FILTER_HEADER_SLOTS;
}

/**
 * The filter row under the column headers, drawn with this kit's controls.
 *
 * In a table the server renders, put it on the head and keep your own header
 * row inside: `<thead adaptFilterHeaderRow …><tr>…</tr></thead>`.
 *
 * @public
 */
@Component({
  selector: "adapt-filter-header-row, thead[adaptFilterHeaderRow]",
  imports: [...TAIGA_CONTROLS, AdaptFilterHeaderChrome],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-content />
    <tr
      adaptFilterHeaderChrome
      [enabled]="enabled()"
      [columns]="columns()"
      [defs]="defs()"
      [source]="source()"
      [labels]="labels()"
      [registry]="registry()"
      [expandable]="expandable()"
      [showReorder]="showReorder()"
      [selection]="selection()"
      [showActions]="showActions()"
      [columnSpacers]="columnSpacers()"
      [cellStyle]="cellStyle()"
      [pinSide]="pinSide()"
      [padStyle]="padStyle()"
      [stickyAttr]="stickyAttr()"
      [classNames]="classNames()"
      [slots]="slots"
    ></tr>
  `,
})
export class AdaptFilterHeaderRow<
  TRow,
> extends AdaptFilterHeaderRowModel<TRow> {
  /** This kit's native controls. */
  protected readonly slots = FILTER_HEADER_SLOTS;
}
