/**
 * One row's actions: a strip of buttons, or a menu behind a "more" button.
 */
import type { RowAction } from "@adapttable/angular";
import {
  AdaptActionIcon,
  AdaptRowActionsHost,
  runRowAction,
} from "@adapttable/angular/adapter";
import { NgComponentOutlet, NgTemplateOutlet } from "@angular/common";
import { ChangeDetectionStrategy, Component, viewChild } from "@angular/core";
import {
  BrnPopover,
  BrnPopoverContent,
  BrnPopoverTrigger,
} from "@spartan-ng/brain/popover";

import { HlmButton } from "../helm/controls";
import { HlmPopoverLabel } from "../helm/popover";
import { provideTablePanels } from "../helm/tableOverlays";

/**
 * One row's actions: a strip of buttons, or a menu behind a "more" button.
 *
 * @internal
 */
@Component({
  providers: [provideTablePanels()],
  selector: "adapt-row-actions",
  imports: [
    AdaptActionIcon,
    BrnPopover,
    HlmPopoverLabel,
    BrnPopoverContent,
    BrnPopoverTrigger,
    HlmButton,
    NgComponentOutlet,
    NgTemplateOutlet,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  templateUrl: "./rowActionButtons.html",
})
export class AdaptRowActions<TRow> extends AdaptRowActionsHost<TRow> {
  private readonly menu = viewChild<BrnPopover>("menu");

  protected run(event: Event, action: RowAction<TRow>): void {
    event.stopPropagation();
    this.menu()?.close();
    runRowAction(action, this.row(), this.confirm(), this.labels().cancel);
  }
}
