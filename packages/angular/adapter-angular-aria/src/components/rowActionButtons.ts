/**
 * One row's actions: a strip of buttons, or a menu behind a "more" button.
 */
import type { RowAction } from "@adapttable/angular";
import {
  AdaptActionIcon,
  AdaptRowActionsHost,
  FLOATING_MENU_STYLE,
  floatMenu,
  runRowAction,
} from "@adapttable/angular/adapter";
import { Menu, MenuItem } from "@angular/aria/menu";
import { NgComponentOutlet, NgTemplateOutlet } from "@angular/common";
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  effect,
  ElementRef,
  inject,
  Injector,
  type OnDestroy,
  signal,
  viewChild,
} from "@angular/core";

import { placeOverlayBelowTrigger } from "./overlayPlacement";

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
    Menu,
    MenuItem,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "adapt-aria", style: "display: contents" },
  templateUrl: "./rowActionButtons.html",
})
export class AdaptRowActions<TRow>
  extends AdaptRowActionsHost<TRow>
  implements OnDestroy
{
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
    super();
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

  /** Runs a button's action. */
  protected run(event: Event, action: RowAction<TRow>): void {
    event.stopPropagation();
    runRowAction(action, this.row(), this.confirm(), this.labels().cancel);
  }

  /**
   * Runs the entry chosen in the menu, by a press, Enter or Space. The menu
   * closes first and its trigger takes the focus, so whatever the action opens
   * can take it from there.
   */
  protected choose(action: RowAction<TRow>): void {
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
