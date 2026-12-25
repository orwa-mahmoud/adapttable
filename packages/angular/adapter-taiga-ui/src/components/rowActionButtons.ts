import type { RowAction } from "@adapttable/angular";
import {
  AdaptActionIcon,
  AdaptPanelFocus,
  AdaptRowActionsHost,
  runRowAction,
} from "@adapttable/angular/adapter";
import { NgComponentOutlet, NgTemplateOutlet } from "@angular/common";
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  signal,
  viewChild,
} from "@angular/core";

import { TAIGA_CONTROLS } from "../taigaControls";

/**
 * One row's actions: a strip of buttons, or a menu behind a "more" button.
 */

/**
 * One row's actions: a strip of buttons, or a menu behind a "more" button.
 *
 * @internal
 */
@Component({
  selector: "adapt-row-actions",
  imports: [
    AdaptActionIcon,
    AdaptPanelFocus,
    ...TAIGA_CONTROLS,
    NgComponentOutlet,
    NgTemplateOutlet,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  templateUrl: "./rowActionButtons.html",
})
export class AdaptRowActions<TRow> extends AdaptRowActionsHost<TRow> {
  protected readonly menuOpen = signal(false);
  private readonly trigger = viewChild<
    ElementRef<HTMLButtonElement>,
    ElementRef<HTMLButtonElement>
  >("trigger", { read: ElementRef });

  protected run(event: Event, action: RowAction<TRow>): void {
    event.stopPropagation();
    this.menuOpen.set(false);
    this.trigger()?.nativeElement.focus();
    runRowAction(action, this.row(), this.confirm(), this.labels().cancel);
  }
}
