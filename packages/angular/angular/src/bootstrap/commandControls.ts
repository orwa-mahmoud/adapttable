/** The command palette's search box, rows and toolbar button, as both Bootstrap kits draw them. */
import type { ToolbarEntrySlotProps } from "@adapttable/core/binding";
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
} from "@angular/core";

import {
  AdaptCommandField,
  type CommandInputSlotProps,
  type CommandItemSlotProps,
} from "../actions/kitCommandPaletteShared";
import { ADAPTTABLE_PALETTE_OPEN } from "../actions/paletteState";

/** The palette's search box. @public */
@Component({
  selector: "adapt-command-input",
  imports: [AdaptCommandField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      style="padding-inline: var(--bs-dropdown-item-padding-x); padding-block-end: var(--bs-dropdown-padding-y)"
    >
      <input
        class="form-control form-control-sm"
        [adaptCommandField]="props()"
        type="text"
        data-adapttable-part="command-input"
        role="combobox"
        aria-expanded="true"
        [attr.aria-controls]="field()['aria-controls']"
        [attr.aria-activedescendant]="field()['aria-activedescendant']"
        [attr.aria-label]="field()['aria-label']"
        [attr.placeholder]="field().placeholder"
        [value]="field().value"
      />
    </div>
  `,
})
export class AdaptBootstrapCommandInput {
  /** The combobox props the chrome computed. */
  readonly props = input.required<CommandInputSlotProps>();
  /** The input's own props. */
  protected readonly field = computed(() => this.props().inputProps);
}

/** One command. @public */
@Component({
  selector: "adapt-command-item",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      class="dropdown-item"
      type="button"
      data-adapttable-part="command-item"
      role="option"
      [id]="props().itemProps.id"
      [attr.aria-selected]="props().itemProps['aria-selected']"
      [attr.aria-disabled]="props().itemProps['aria-disabled']"
      [disabled]="props().command.disabled === true"
      [attr.data-active]="props().active ? '' : null"
      [class.active]="props().active"
      style="text-align: start"
      (click)="props().itemProps.onClick()"
      (mouseenter)="props().itemProps.onMouseEnter()"
    >
      {{ props().command.label }}
    </button>
  `,
})
export class AdaptBootstrapCommandItem {
  /** The row's props. */
  readonly props = input.required<CommandItemSlotProps>();
}

/** A toolbar control that opens the palette. @public */
@Component({
  selector: "adapt-command-palette-button",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (open?.(); as state) {
      <button
        class="btn btn-outline-secondary btn-sm"
        type="button"
        data-adapttable-part="command-palette-button"
        aria-haspopup="dialog"
        [attr.aria-expanded]="state.open"
        (click)="state.setOpen(true)"
      >
        {{ props().labels.commandPalette }}
      </button>
    }
  `,
})
export class AdaptBootstrapCommandPaletteButton {
  /** The toolbar's props. */
  readonly props = input.required<ToolbarEntrySlotProps>();
  /** The palette, when one is armed. */
  readonly open = inject(ADAPTTABLE_PALETTE_OPEN, { optional: true });
}
