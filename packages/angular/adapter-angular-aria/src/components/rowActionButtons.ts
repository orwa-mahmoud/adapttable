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
  FLOATING_MENU_STYLE,
  floatMenu,
  resolveDisabledReason,
  resolveRenderer,
  rowActionIcon,
  runRowAction,
  visibleRowActions,
} from "@adapttable/angular/adapter";
import { Menu, MenuItem } from "@angular/aria/menu";
import { NgComponentOutlet, NgTemplateOutlet } from "@angular/common";
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  type ElementRef,
  inject,
  Injector,
  input,
  type OnDestroy,
  signal,
  viewChild,
} from "@angular/core";

import type { DataTableClassNames } from "../types";
import { placeOverlayBelowTrigger } from "./overlayPlacement";

/**
 * One row's actions: a strip of buttons, or a menu behind a "more" button.
 *
 * @internal
 */
@Component({
  selector: "adapt-row-actions",
  imports: [NgComponentOutlet, NgTemplateOutlet, Menu, MenuItem],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "adapt-aria", style: "display: contents" },
  templateUrl: "./rowActionButtons.html",
})
export class AdaptRowActions<TRow> implements OnDestroy {
  /** The host's icon for an action, drawn in place of its label. */
  protected readonly actionIcon = rowActionIcon;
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
  /** A strip of buttons, or a menu. */
  readonly layout = input<RowActionsLayout | undefined>();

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

  private readonly menu = viewChild<ElementRef<HTMLDetailsElement>>("menu");
  /**
   * The items, from the menu's first use on: a row nobody opens builds none.
   * A press or focus on the trigger comes a render before the menu opens.
   */
  protected readonly menuDrawn = signal(false);
  protected readonly listStyle = FLOATING_MENU_STYLE;
  private readonly list = viewChild<ElementRef<HTMLElement>>("list");
  private readonly injector = inject(Injector);
  /** Ends the open menu's float. */
  private settle: (() => void) | undefined;

  constructor() {
    // Captured: the Angular Aria menu inside the disclosure stops Escape
    // before it bubbles to the disclosure.
    effect((onCleanup) => {
      const menu = this.menu()?.nativeElement;
      if (!menu) return;
      const onKey = (event: KeyboardEvent): void => {
        if (event.key === "Escape") this.closeMenu(event, menu);
      };
      menu.addEventListener("keydown", onKey, true);
      onCleanup(() => menu.removeEventListener("keydown", onKey, true));
    });
  }

  protected readonly items = computed(() =>
    visibleRowActions(this.actions(), this.row()).map((action) => {
      const reason = resolveDisabledReason(action.disabledReason?.(this.row()));
      return {
        action,
        reason,
        disabled:
          reason !== undefined || (action.isDisabled?.(this.row()) ?? false),
      };
    })
  );

  /** Draws the open menu's list and floats it beside the trigger until it closes. */
  protected toggled(menu: HTMLDetailsElement): void {
    this.menuDrawn.set(true);
    this.settle?.();
    this.settle = undefined;
    if (!menu.open) return;
    afterNextRender(
      () => {
        const list = this.list()?.nativeElement;
        if (menu.open && list && !this.settle)
          this.settle = floatMenu(menu, list, placeOverlayBelowTrigger);
      },
      { injector: this.injector }
    );
  }

  ngOnDestroy(): void {
    this.settle?.();
  }

  protected run(event: Event, action: RowAction<TRow>): void {
    event.stopPropagation();
    const menu = this.menu()?.nativeElement;
    menu?.removeAttribute("open");
    menu?.querySelector("summary")?.focus();
    runRowAction(action, this.row(), this.confirm(), this.labels().cancel);
  }

  /** Escape closes an open menu and hands focus back to its trigger. */
  private closeMenu(event: Event, menu: HTMLDetailsElement): void {
    if (!menu.open) return;
    event.preventDefault();
    event.stopPropagation();
    menu.open = false;
    menu.querySelector("summary")?.focus();
  }
}
