/**
 * One row's actions as a menu behind a "more" button. `rowActions()` brings
 * it, so a table without row actions never loads NG-ZORRO's menu.
 */
import type { RowAction, TableLabels } from "@adapttable/angular";
import { type ActionItem, AdaptActionIcon } from "@adapttable/angular/adapter";
import {
  afterEveryRender,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  Injector,
  input,
  type Signal,
  signal,
  viewChild,
  ViewEncapsulation,
} from "@angular/core";
import { NzButtonModule } from "ng-zorro-antd/button";
import { NzDropdownModule } from "ng-zorro-antd/dropdown";

import type { DataTableClassNames } from "../types";

/**
 * One row's actions behind a "more" button.
 *
 * @internal
 */
@Component({
  selector: "adapt-row-actions-menu",
  imports: [AdaptActionIcon, NzButtonModule, NzDropdownModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  templateUrl: "./rowActionsMenu.html",
  // NG-ZORRO styles a menu entry as a list item. A real button keeps the
  // keyboard, so it drops the browser's own frame and lets that style show.
  styles: `
    :where(button.adapt-zorro-menu-item) {
      inline-size: 100%;
      border: 0;
      background: none;
      font: inherit;
      text-align: start;
    }
  `,
  encapsulation: ViewEncapsulation.None,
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

  private readonly trigger = viewChild<
    ElementRef<HTMLButtonElement>,
    ElementRef<HTMLButtonElement>
  >("trigger", { read: ElementRef });
  private readonly menuPanel = viewChild<
    ElementRef<HTMLElement>,
    ElementRef<HTMLElement>
  >("menuPanel", { read: ElementRef });
  protected readonly menuOpen = signal(false);
  /** The items, from the menu's first opening on. */
  protected readonly menuDrawn = signal(false);
  private readonly injector = inject(Injector);
  private focusLast = false;

  /** Focus the opened menu's first or last item, once the item can take it. */
  private focusItem(): boolean {
    const panel = this.menuPanel()?.nativeElement;
    // NG-ZORRO attaches its template after its visibility debounce. Focusing
    // the still-detached projected nodes earlier is ignored by the browser.
    if (!panel?.isConnected) return false;
    const buttons = [
      ...panel.querySelectorAll<HTMLButtonElement>(
        'button[role="menuitem"]:not(:disabled)'
      ),
    ];
    const target = buttons.at(this.focusLast ? -1 : 0);
    target?.focus();
    return target !== undefined;
  }

  protected setMenuOpen(open: boolean): void {
    if (open === this.menuOpen()) return;
    this.menuOpen.set(open);
    if (!open) return;
    this.menuDrawn.set(true);
    // Only an opening menu waits for a render; a closed row asks for none.
    const waiting = afterEveryRender(
      () => {
        if (!this.menuOpen() || this.focusItem()) waiting.destroy();
      },
      { injector: this.injector }
    );
  }

  protected triggerKey(event: KeyboardEvent): void {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") {
      this.closeMenu(event);
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    this.focusLast = event.key === "ArrowUp";
    this.setMenuOpen(true);
  }

  /** NG-ZORRO supplies the menu surface; its button items retain native keyboard focus. */
  protected menuKey(event: KeyboardEvent): void {
    if (event.key === "Escape") {
      this.closeMenu(event);
      return;
    }
    if (event.key === "Tab") {
      this.menuOpen.set(false);
      this.trigger()?.nativeElement.focus();
      return;
    }
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
    const menu = this.menuPanel()?.nativeElement;
    const buttons = menu
      ? [
          ...menu.querySelectorAll<HTMLButtonElement>(
            'button[role="menuitem"]:not(:disabled)'
          ),
        ]
      : [];
    if (buttons.length === 0) return;
    event.preventDefault();
    event.stopPropagation();
    const active = buttons.indexOf(
      menu?.ownerDocument.activeElement as HTMLButtonElement
    );
    let target =
      (active + (event.key === "ArrowDown" ? 1 : -1) + buttons.length) %
      buttons.length;
    if (event.key === "Home") target = 0;
    if (event.key === "End") target = buttons.length - 1;
    buttons[target]?.focus();
  }

  protected closeMenu(event: KeyboardEvent): void {
    if (event.key !== "Escape") return;
    event.preventDefault();
    event.stopPropagation();
    this.menuOpen.set(false);
    this.trigger()?.nativeElement.focus();
  }

  protected run(event: Event, item: ActionItem<RowAction<never>>): void {
    event.stopPropagation();
    if (item.disabled) return;
    this.menuOpen.set(false);
    this.trigger()?.nativeElement.focus();
    this.onRun()(item.action);
  }
}
