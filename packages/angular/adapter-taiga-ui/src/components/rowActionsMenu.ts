/**
 * One row's actions as a menu behind a "more" button. `rowActions()` brings
 * it, so a table without row actions never loads the menu.
 */
import type { RowAction, TableLabels } from "@adapttable/angular";
import {
  type ActionItem,
  AdaptActionIcon,
  AdaptPanelFocus,
} from "@adapttable/angular/adapter";
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  input,
  type Signal,
  signal,
  viewChild,
} from "@angular/core";

import { TAIGA_CONTROLS } from "../taigaControls";
import type { DataTableClassNames } from "../types";

/**
 * One row's actions behind a "more" button.
 *
 * @internal
 */
@Component({
  selector: "adapt-row-actions-menu",
  imports: [AdaptActionIcon, AdaptPanelFocus, ...TAIGA_CONTROLS],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  templateUrl: "./rowActionsMenu.html",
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

  protected readonly menuOpen = signal(false);
  private readonly trigger = viewChild<
    ElementRef<HTMLButtonElement>,
    ElementRef<HTMLButtonElement>
  >("trigger", { read: ElementRef });

  protected run(event: Event, action: RowAction<never>): void {
    event.stopPropagation();
    this.menuOpen.set(false);
    this.trigger()?.nativeElement.focus();
    this.onRun()(action);
  }
}
