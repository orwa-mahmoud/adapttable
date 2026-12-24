/**
 * One row's actions: a strip of buttons, or the menu `rowActions()` brings.
 */
import type {
  ConfirmHandler,
  RowAction,
  RowActionParts,
  RowActionsContext,
  RowActionsLayout,
  RowActionsRenderer,
  TableLabels,
} from "@adapttable/angular";
import {
  type ActionItem,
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
  type Signal,
  signal,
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
 * One row's actions: a strip of buttons, or the menu `rowActions()` brings.
 *
 * @internal
 */
@Component({
  selector: "adapt-row-actions",
  imports: [AdaptActionIcon, NgComponentOutlet, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  templateUrl: "./rowActionButtons.html",
})
export class AdaptRowActions<TRow> {
  protected readonly dangerButton = DANGER_BUTTON_STYLE;
  /** Minimum native control size for the mobile card surface. */
  readonly minTargetSize = input<number>();
  /** The row. */
  readonly row = input.required<TRow>();
  /** Its actions. */
  readonly actions = input.required<readonly RowAction<TRow>[]>();
  /** Asks before an action that declares a `confirm`. */
  readonly confirm = input.required<ConfirmHandler>();
  /** Resolved labels. */
  readonly labels = input.required<Required<TableLabels>>();
  /** A strip of buttons, or the menu. */
  readonly layout = input<RowActionsLayout | undefined>();
  /**
   * What `rowActions()` brings: the menu, and the hint on a blocked action.
   * Without it the actions are a strip of buttons, and a blocked one says why
   * in its title.
   */
  readonly parts = input<RowActionParts>();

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

  protected readonly items = computed(() =>
    rowActionItems(this.actions(), this.row())
  );

  /** Run an action, behind its confirmation. */
  protected readonly runAction = (action: RowAction<TRow>): void => {
    runRowAction(action, this.row(), this.confirm(), this.labels().cancel);
  };

  protected run(event: Event, action: RowAction<TRow>): void {
    event.stopPropagation();
    this.runAction(action);
  }
}

/**
 * One row's actions behind a "more" button.
 *
 * @internal
 */
@Component({
  selector: "adapt-row-actions-menu",
  imports: [
    AdaptActionIcon,
    AdaptMenuKeys,
    AdaptPanelFocus,
    BsDropdownDirective,
    BsDropdownMenuDirective,
    BsDropdownToggleDirective,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  template: `
    <div
      dropdown
      [isAnimated]="false"
      [container]="overlayContainer()"
      [autoClose]="true"
      [insideClick]="true"
      (isOpenChange)="menuOpen.set($event)"
      #menu="bs-dropdown"
      data-adapttable-part="row-actions-menu"
      [class]="classNames().rowActionsMenu"
      (pointerdown)="$event.stopPropagation()"
    >
      <button
        type="button"
        dropdownToggle
        #trigger
        class="btn btn-outline-secondary btn-sm"
        data-adapttable-part="row-actions-trigger"
        [style.min-width.px]="minTargetSize()"
        [style.min-height.px]="minTargetSize()"
        [attr.aria-controls]="menuId"
        aria-haspopup="menu"
        [class]="classNames().rowActionsTrigger"
        [attr.aria-label]="labels().rowActionsMenu"
        (click)="$event.stopPropagation()"
      >
        ⋮
      </button>
      <div
        class="dropdown-menu"
        *dropdownMenu
        #list
        adaptPanelFocus
        adaptMenuKeys
        role="menu"
        [id]="menuId"
        [class]="classNames().rowActionsList"
        (keydown.escape)="
          $event.preventDefault();
          $event.stopPropagation();
          menu.hide();
          trigger.focus()
        "
      >
        @for (item of items()(); track item.action.key) {
          <button
            class="dropdown-item"
            role="menuitem"
            type="button"
            data-adapttable-part="action-button"
            [style.min-width.px]="minTargetSize()"
            [style.min-height.px]="minTargetSize()"
            [class]="classNames().actionButton"
            [attr.aria-label]="item.action.label"
            [attr.title]="item.reason ?? null"
            [attr.data-color]="item.action.color ?? null"
            [style]="item.danger ? dangerItem : null"
            [disabled]="item.disabled"
            (click)="run($event, item.action)"
          >
            <span style="text-align: start">
              @if (item.icon; as icon) {
                <adapt-action-icon [icon]="icon" />
              }
              {{ item.action.label }}
              @if (item.reason) {
                <small style="display: block; white-space: normal">{{
                  item.reason
                }}</small>
              }
            </span>
          </button>
        }
      </div>
    </div>
  `,
})
export class AdaptRowActionsMenu {
  /** Minimum native control size for the mobile card surface. */
  readonly minTargetSize = input<number>();
  /** The row's actions, read once the menu draws them. */
  readonly items =
    input.required<Signal<readonly ActionItem<RowAction<never>>[]>>();
  /** Resolved labels. */
  readonly labels = input.required<Required<TableLabels>>();
  /** Class hooks shared by desktop and mobile actions. */
  readonly classNames = input<DataTableClassNames>({});
  /** Runs an action, behind its confirmation. */
  readonly onRun = input.required<(action: RowAction<never>) => void>();

  protected readonly dangerItem = DANGER_ITEM_STYLE;
  protected readonly menuId = `adapt-ngx-bootstrap-row-actions-${nextRowActionsId++}`;
  protected readonly overlayContainer = injectBootstrapOverlayContainer();
  private readonly menu = viewChild(BsDropdownDirective);
  protected readonly menuOpen = signal(false);
  private readonly list = viewChild<ElementRef<HTMLElement>>("list");
  private readonly trigger = viewChild<ElementRef<HTMLElement>>("trigger");

  constructor() {
    // The menu lines its end edge up with the trigger's, inside the window.
    afterRenderEffect((cleanup) => {
      const pane = this.list()?.nativeElement;
      const anchor = this.trigger()?.nativeElement;
      if (!this.menuOpen() || !pane || !anchor) return;
      cleanup(followBootstrapPane(pane, { anchor, dir: directionOf(anchor) }));
    });
  }

  protected run(event: Event, action: RowAction<never>): void {
    event.stopPropagation();
    this.menu()?.hide();
    this.trigger()?.nativeElement.focus();
    this.onRun()(action);
  }
}
