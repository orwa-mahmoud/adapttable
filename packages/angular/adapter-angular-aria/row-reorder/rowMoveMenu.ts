/**
 * Native destination menu for row reorder: targets and a confirmation
 * dialog when the move policy asks for one.
 */
import {
  AdaptFloatingDetails,
  AdaptMenuKeys,
  AdaptNativeMoveMenu,
  AdaptPanelFocus,
  type RowMoveMenuSlotProps,
} from "@adapttable/angular/adapter";
import { placeOverlayBelowTrigger } from "@adapttable/angular-aria";
import { ChangeDetectionStrategy, Component, input } from "@angular/core";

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

/**
 * Nested-row destination menu and confirmation, drawn with native details.
 *
 * @public
 */
@Component({
  imports: [
    AdaptFloatingDetails,
    AdaptMenuKeys,
    AdaptNativeMoveMenu,
    AdaptPanelFocus,
  ],
  selector: "adapt-row-move-menu",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "adapt-aria", style: "display: contents" },
  template: `
    @let p = props();
    <details
      #menu="adaptNativeMoveMenu"
      [adaptNativeMoveMenu]="p"
      data-adapttable-part="row-move-menu"
      [adaptFloatingDetails]="list"
      [place]="place"
      (toggle)="$any($event.target).open ? keys.focusFirst() : undefined"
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
export class AdaptRowMoveMenu {
  /** Menu label, targets and optional confirmation. */
  readonly props = input.required<RowMoveMenuSlotProps>();

  protected readonly triggerStyle = {
    ...REORDER_BUTTON,
    cursor: "pointer",
    listStyle: "none",
  };
  protected readonly place = placeOverlayBelowTrigger;
}
