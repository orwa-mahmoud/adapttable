/**
 * One row's actions: a strip of buttons, or a menu behind a "more" button.
 */
import { injectElementId } from "@adapttable/angular";
import type { RowAction } from "@adapttable/angular";
import {
  AdaptActionIcon,
  AdaptMenuKeys,
  AdaptPanelFocus,
  AdaptRowActionsHost,
  runRowAction,
} from "@adapttable/angular/adapter";
import { NgComponentOutlet, NgTemplateOutlet } from "@angular/common";
import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  type ElementRef,
  signal,
  viewChild,
} from "@angular/core";
import {
  BsDropdownDirective,
  BsDropdownMenuDirective,
  BsDropdownToggleDirective,
} from "ngx-bootstrap/dropdown";

import { injectBootstrapOverlayContainer } from "./bootstrapOverlay";
import { directionOf, followBootstrapPane } from "./bootstrapPopoverGeometry";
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
    AdaptMenuKeys,
    AdaptPanelFocus,
    NgComponentOutlet,
    NgTemplateOutlet,
    BsDropdownDirective,
    BsDropdownMenuDirective,

    BsDropdownToggleDirective,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  templateUrl: "./rowActionButtons.html",
})
export class AdaptRowActions<TRow> extends AdaptRowActionsHost<TRow> {
  protected readonly dangerItem = DANGER_ITEM_STYLE;
  protected readonly dangerButton = DANGER_BUTTON_STYLE;
  protected readonly menuId = injectElementId(
    "adapt-ngx-bootstrap-row-actions"
  );
  protected readonly overlayContainer = injectBootstrapOverlayContainer();

  private readonly menu = viewChild(BsDropdownDirective);
  protected readonly menuOpen = signal(false);
  private readonly list = viewChild<ElementRef<HTMLElement>>("list");
  private readonly trigger = viewChild<ElementRef<HTMLElement>>("trigger");

  constructor() {
    super();
    // The menu lines its end edge up with the trigger's, inside the window.
    afterRenderEffect((cleanup) => {
      const pane = this.list()?.nativeElement;
      const anchor = this.trigger()?.nativeElement;
      if (!this.menuOpen() || !pane || !anchor) return;
      cleanup(followBootstrapPane(pane, { anchor, dir: directionOf(anchor) }));
    });
  }

  protected run(event: Event, action: RowAction<TRow>): void {
    event.stopPropagation();
    this.menu()?.hide();
    this.trigger()?.nativeElement.focus();
    runRowAction(action, this.row(), this.confirm(), this.labels().cancel);
  }
}
