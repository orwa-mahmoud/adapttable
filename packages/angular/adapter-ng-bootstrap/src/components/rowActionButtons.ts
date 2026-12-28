/**
 * One row's actions: a strip of buttons, or a menu behind a "more" button.
 */
import { injectElementId } from "@adapttable/angular";
import type { RowAction } from "@adapttable/angular";
import {
  AdaptActionIcon,
  AdaptRowActionsHost,
  runRowAction,
} from "@adapttable/angular/adapter";
import { NgComponentOutlet, NgTemplateOutlet } from "@angular/common";
import {
  ChangeDetectionStrategy,
  Component,
  type ElementRef,
  signal,
  viewChild,
} from "@angular/core";
import {
  NgbDropdown,
  NgbDropdownButtonItem,
  NgbDropdownItem,
  NgbDropdownMenu,
  NgbDropdownToggle,
} from "@ng-bootstrap/ng-bootstrap/dropdown";

import { bootstrapPopperOptions } from "./bootstrapPositioning";
import { DANGER_BUTTON_STYLE, DANGER_ITEM_STYLE } from "./dangerStyle";

/**
 * One row's actions: a strip of buttons, or a menu behind a "more" button.
 *
 * @internal
 */
@Component({
  selector: "adapt-row-actions",
  imports: [
    AdaptActionIcon,
    NgComponentOutlet,
    NgTemplateOutlet,
    NgbDropdown,
    NgbDropdownMenu,
    NgbDropdownButtonItem,
    NgbDropdownItem,
    NgbDropdownToggle,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  templateUrl: "./rowActionButtons.html",
})
export class AdaptRowActions<TRow> extends AdaptRowActionsHost<TRow> {
  protected readonly dangerItem = DANGER_ITEM_STYLE;
  protected readonly dangerButton = DANGER_BUTTON_STYLE;
  protected readonly menuId = injectElementId("adapt-ng-bootstrap-row-actions");
  protected readonly popperOptions = bootstrapPopperOptions;

  private readonly menu = viewChild(NgbDropdown);
  private readonly trigger = viewChild<ElementRef<HTMLElement>>("trigger");
  /**
   * The items, from the menu's first use on: a row nobody opens builds none.
   * A press or focus on the trigger comes a render before the menu opens.
   */
  protected readonly menuDrawn = signal(false);

  protected run(event: Event, action: RowAction<TRow>): void {
    event.stopPropagation();
    this.menu()?.close();
    this.trigger()?.nativeElement.focus();
    runRowAction(action, this.row(), this.confirm(), this.labels().cancel);
  }
}
