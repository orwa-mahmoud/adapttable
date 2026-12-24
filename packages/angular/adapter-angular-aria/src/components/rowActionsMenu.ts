/**
 * One row's actions as a menu behind a "more" button. `rowActions()` brings
 * it, so a table without row actions never loads Angular Aria's menu.
 */
import type { RowAction, TableLabels } from "@adapttable/angular";
import {
  type ActionItem,
  AdaptActionIcon,
  FLOATING_MENU_STYLE,
  floatMenu,
} from "@adapttable/angular/adapter";
import { Menu, MenuItem } from "@angular/aria/menu";
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  type OnDestroy,
  type Signal,
  signal,
  viewChild,
} from "@angular/core";

import type { DataTableClassNames } from "../types";
import { placeOverlayBelowTrigger } from "./overlayPlacement";

/**
 * One row's actions behind a "more" button.
 *
 * @internal
 */
@Component({
  selector: "adapt-row-actions-menu",
  imports: [AdaptActionIcon, Menu, MenuItem],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "adapt-aria", style: "display: contents" },
  templateUrl: "./rowActionsMenu.html",
})
export class AdaptRowActionsMenu implements OnDestroy {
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
    // A reader may open a server's page before Angular listens to it: the host
    // element then already holds the open menu.
    const drawn = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement
      .firstElementChild as HTMLDetailsElement | null;
    if (drawn?.open) {
      afterNextRender(() => {
        this.toggled(drawn);
      });
    }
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

  protected run(event: Event, action: RowAction<never>): void {
    event.stopPropagation();
    const menu = this.menu()?.nativeElement;
    menu?.removeAttribute("open");
    menu?.querySelector("summary")?.focus();
    this.onRun()(action);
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
