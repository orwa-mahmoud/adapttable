/**
 * One row's actions: a strip of buttons, or a menu behind a "more" button.
 */
import type {
  ConfirmHandler,
  RowAction,
  RowActionsContext,
  RowActionsLayout,
  RowActionsRenderer,
  TableLabels,
} from "@adapttable/angular";
import {
  AdaptActionIcon,
  AdaptMenuKeys,
  AdaptPanelFocus,
  resolveRenderer,
  rowActionItems,
  runRowAction,
} from "@adapttable/angular/adapter";
import { NgComponentOutlet, NgTemplateOutlet } from "@angular/common";
import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  type ElementRef,
  input,
  signal,
  type Type,
  viewChild,
} from "@angular/core";
import {
  BsDropdownDirective,
  BsDropdownMenuDirective,
  BsDropdownToggleDirective,
} from "ngx-bootstrap/dropdown";

import type { DataTableClassNames } from "../types";
import { injectBootstrapOverlayContainer } from "./bootstrapOverlay";
import { directionOf, followBootstrapPane } from "./bootstrapPopoverGeometry";
import { DANGER_BUTTON_STYLE, DANGER_ITEM_STYLE } from "./dangerStyle";

let nextRowActionsId = 0;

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
export class AdaptRowActions<TRow> {
  protected readonly dangerItem = DANGER_ITEM_STYLE;
  protected readonly dangerButton = DANGER_BUTTON_STYLE;
  /** Minimum native control size for the mobile card surface. */
  readonly minTargetSize = input<number>();
  protected readonly menuId = `adapt-ngx-bootstrap-row-actions-${nextRowActionsId++}`;
  protected readonly overlayContainer = injectBootstrapOverlayContainer();
  /** The row. */
  readonly row = input.required<TRow>();
  /** Its actions. */
  readonly actions = input.required<readonly RowAction<TRow>[]>();
  /** Asks before an action that declares a `confirm`. */
  readonly confirm = input.required<ConfirmHandler>();
  /** Resolved labels. */
  readonly labels = input.required<Required<TableLabels>>();
  /** A strip of buttons, or a menu. */
  readonly layout = input<RowActionsLayout | undefined>();

  /**
   * Draws why an action is blocked. Without one the button's title says so, and
   * the button takes the pointer its library's style keeps from it.
   */
  readonly hint = input<Type<unknown>>();

  /** Host override, handed the same resolved actions and confirmation gate. */
  readonly render = input<RowActionsRenderer<TRow>>();
  /** Class hooks shared by desktop and mobile actions. */
  readonly classNames = input<DataTableClassNames>({});

  protected readonly context = computed<RowActionsContext<TRow>>(() => ({
    $implicit: this.row(),
    row: this.row(),
    actions: this.actions(),
    confirm: this.confirm(),
    labels: this.labels(),
  }));

  protected readonly renderer = computed(() =>
    resolveRenderer(this.render(), this.context())
  );

  private readonly menu = viewChild(BsDropdownDirective);
  protected readonly menuOpen = signal(false);
  private readonly list = viewChild<ElementRef<HTMLElement>>("list");
  private readonly trigger = viewChild<ElementRef<HTMLElement>>("trigger");

  protected readonly items = computed(() =>
    rowActionItems(this.actions(), this.row())
  );

  constructor() {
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
