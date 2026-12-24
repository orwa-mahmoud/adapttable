/**
 * Native destination menu for row reorder: targets and a confirmation
 * dialog when the move policy asks for one.
 */
import {
  AdaptMenuKeys,
  AdaptNativeMoveMenu,
  AdaptPanelFocus,
  floatMenu,
  type RowMoveMenuSlotProps,
} from "@adapttable/angular/adapter";
import { placeOverlayBelowTrigger } from "@adapttable/angular-aria";
import {
  ChangeDetectionStrategy,
  Component,
  input,
  type OnDestroy,
} from "@angular/core";

const REORDER_BUTTON = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  width: "1.75em",
  height: "1.75em",
  flexShrink: "0",
  padding: "0",
  border: "none",
  background: "transparent",
  color: "inherit",
  cursor: "pointer",
} as const;

/** Put the menu at its button's start edge, where the row begins. */
function placeAtTriggerStart(
  list: HTMLElement,
  trigger: HTMLElement,
  dir: "ltr" | "rtl"
): void {
  placeOverlayBelowTrigger(list, trigger, dir === "rtl" ? "ltr" : "rtl");
}

/**
 * Nested-row destination menu and confirmation, drawn with native details.
 *
 * @public
 */
@Component({
  imports: [AdaptMenuKeys, AdaptNativeMoveMenu, AdaptPanelFocus],
  selector: "adapt-row-move-menu",
  styles: `
    /* In a card the menu's button takes a whole fingertip, as its
       neighbours do. */
    :host-context([data-adapttable-part="card"])
      [data-adapttable-part="row-move-menu-trigger"] {
      min-width: 2.75rem;
      min-height: 2.75rem;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "adapt-aria", style: "display: contents" },
  template: `
    @let p = props();
    <details
      #menu="adaptNativeMoveMenu"
      [adaptNativeMoveMenu]="p"
      data-adapttable-part="row-move-menu"
      #details
      (toggle)="toggled(details, list, keys)"
      style="display: inline-block; position: relative"
    >
      <summary
        [attr.aria-label]="p.label"
        data-adapttable-part="row-move-menu-trigger"
        [style]="triggerStyle"
      >
        ⋮
      </summary>
      <div
        [attr.role]="p.confirmation ? null : 'menu'"
        [attr.aria-label]="p.confirmation ? null : p.label"
        data-adapttable-part="row-move-menu-content"
        adaptMenuKeys
        #keys="adaptMenuKeys"
        #list
        style="position: fixed; box-sizing: border-box; margin: 0; overflow-y: auto; min-width: 12rem; padding: 0.5rem; border: 1px solid color-mix(in srgb, currentColor 20%, transparent); border-radius: 0.375rem; background: Canvas; color: CanvasText"
      >
        @if (p.confirmation; as confirmation) {
          <div
            role="alertdialog"
            [attr.aria-label]="confirmation.title"
            data-adapttable-part="row-move-confirmation"
          >
            <strong>{{ confirmation.title }}</strong>
            <p>{{ confirmation.description }}</p>
            <button type="button" (click)="menu.finish(confirmation.onConfirm)">
              {{ confirmation.confirmLabel }}
            </button>
            <button
              adaptPanelFocus
              type="button"
              (click)="menu.finish(confirmation.onCancel)"
            >
              {{ confirmation.cancelLabel }}
            </button>
          </div>
        } @else {
          @for (item of p.items; track item.id) {
            <button
              type="button"
              role="menuitem"
              [disabled]="item.disabled"
              [attr.title]="item.disabledReason ?? null"
              data-adapttable-part="row-move-menu-item"
              style="display: block; width: 100%; min-height: 2.75rem; text-align: start"
              (click)="menu.choose(item.onSelect)"
            >
              {{ item.label }}
            </button>
          }
        }
      </div>
    </details>
  `,
})
export class AdaptRowMoveMenu implements OnDestroy {
  /** Menu label, targets and optional confirmation. */
  readonly props = input.required<RowMoveMenuSlotProps>();

  protected readonly triggerStyle = {
    ...REORDER_BUTTON,
    cursor: "pointer",
    listStyle: "none",
  };

  /** Ends the open menu's float. */
  private settle: (() => void) | undefined;

  /** Float the open menu: inside its cell the scroll box would clip it. */
  protected toggled(
    details: HTMLDetailsElement,
    list: HTMLElement,
    keys: AdaptMenuKeys
  ): void {
    this.settle?.();
    this.settle = undefined;
    if (!details.open) return;
    this.settle = floatMenu(details, list, placeAtTriggerStart);
    keys.focusFirst();
  }

  ngOnDestroy(): void {
    this.settle?.();
  }
}
