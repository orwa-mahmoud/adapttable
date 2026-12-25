/** The command palette's search box and rows, as both Bootstrap kits draw them. */
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from "@angular/core";

import {
  AdaptCommandField,
  type CommandInputSlotProps,
  type CommandItemSlotProps,
} from "../actions/kitCommandPaletteShared";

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
