import {
  AdaptRowReorderButtonsChrome,
  type RowReorderButtonsProps,
  type RowReorderButtonsSlots,
  type RowReorderMoveButtonProps,
} from "@adapttable/angular/adapter";
import { ɵTAIGA_CONTROLS as TAIGA_CONTROLS } from "@adapttable/taiga-ui";
import { ChangeDetectionStrategy, Component, input } from "@angular/core";

import { AdaptRowMoveMenu } from "./rowMoveMenu";

/**
 * Native mobile up/down buttons for row reorder — the kit fill for the
 * buttons slot.
 */

@Component({
  imports: [...TAIGA_CONTROLS],
  selector: "adapt-row-reorder-move-button",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  template: `
    @let p = props();
    <button
      tuiButton
      size="s"
      appearance="secondary"
      type="button"
      [attr.data-adapttable-part]="p.part"
      [attr.aria-label]="p.label"
      [disabled]="p.disabled"
      [class]="p.className"
      style="display: inline-flex; align-items: center; justify-content: center; min-width: 2.75rem; min-height: 2.75rem; flex-shrink: 0; padding: 0; border: none; background: transparent; color: inherit; cursor: pointer"
      (click)="p.onClick()"
    >
      {{ p.part === "row-reorder-up" ? "↑" : "↓" }}
    </button>
  `,
})
class AdaptRowReorderMoveButton {
  readonly props = input.required<RowReorderMoveButtonProps>();
}

/**
 * Keyboard-reachable move-up and move-down for a row — fills
 * {@link ROW_REORDER_BUTTONS}.
 *
 * @public
 */
@Component({
  selector: "adapt-row-reorder-buttons",
  imports: [...TAIGA_CONTROLS, AdaptRowReorderButtonsChrome],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  template: `
    @let p = props();
    <adapt-row-reorder-buttons-chrome
      [reorder]="p.reorder"
      [labels]="p.labels"
      [localIndex]="p.localIndex"
      [row]="p.row"
      [windowStart]="p.windowStart"
      [rowCount]="p.rowCount"
      [className]="p.className"
      [upClassName]="p.upClassName"
      [downClassName]="p.downClassName"
      [slots]="slots"
    />
  `,
})
export class AdaptRowReorderButtons<TRow> {
  /** Buttons props from the table's reorder slot. */
  readonly props = input.required<RowReorderButtonsProps<TRow>>();

  protected readonly slots: RowReorderButtonsSlots = {
    Button: AdaptRowReorderMoveButton,
    Menu: AdaptRowMoveMenu,
  };
}
