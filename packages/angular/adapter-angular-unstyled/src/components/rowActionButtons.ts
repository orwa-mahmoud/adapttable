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
import { NgComponentOutlet, NgTemplateOutlet } from "@angular/common";
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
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
  imports: [AdaptActionIcon, NgComponentOutlet, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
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

  protected run(event: Event, action: RowAction<TRow>): void {
    event.stopPropagation();
    const menu = this.menu()?.nativeElement;
    menu?.removeAttribute("open");
    menu?.querySelector("summary")?.focus();
    runRowAction(action, this.row(), this.confirm(), this.labels().cancel);
  }

  /** Escape closes an open menu and hands focus back to its trigger. */
  protected closeMenu(event: Event, menu: HTMLDetailsElement): void {
    if (!menu.open) return;
    event.preventDefault();
    event.stopPropagation();
    menu.open = false;
    menu.querySelector("summary")?.focus();
  }
}
