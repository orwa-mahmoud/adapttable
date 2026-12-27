/**
 * The desktop table body: header, rows, reorder handles and cell editors.
 */
import {
  AdaptAttrs,
  AdaptDesktopStructure,
  AdaptDesktopTableHost,
  AdaptHeaderTemplate,
  AdaptHeaderTemplateSlot,
} from "@adapttable/angular/adapter";
import { NgTemplateOutlet } from "@angular/common";
import { ChangeDetectionStrategy, Component } from "@angular/core";

/**
 * The desktop table drawn with native elements. Layout, rows and part names
 * come from `AdaptDesktopStructure`; this kit fills the slots.
 *
 * @internal
 */
@Component({
  selector: "adapt-desktop-table",
  providers: [AdaptHeaderTemplateSlot],
  imports: [
    AdaptAttrs,
    AdaptHeaderTemplate,
    AdaptDesktopStructure,
    NgTemplateOutlet,
  ],
  templateUrl: "./desktopTable.html",
  // No weight of their own, so a page's own rules for these parts win.
  styles: `
    :where([data-adapttable-part="sort-button"]) {
      color: inherit;
      font: inherit;
    }
    :where([data-adapttable-part="header-cell"]) {
      position: relative;
    }
    :where([data-adapttable-part="resize-handle"]) {
      position: absolute;
      inset-inline-end: 0;
      top: 0;
      width: 8px;
      height: 100%;
      cursor: col-resize;
      touch-action: none;
      user-select: none;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
})
export class AdaptDesktopTable<TRow> extends AdaptDesktopTableHost<TRow> {}
