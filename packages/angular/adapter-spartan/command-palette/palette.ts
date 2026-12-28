/**
 * The command palette and its toolbar button, drawn with Brain/Helm controls.
 */
import {
  AdaptCommandEmpty,
  AdaptCommandField,
  AdaptCommandPaletteChrome,
  ADAPTTABLE_PALETTE_OPEN,
  type CommandInputSlotProps,
  type CommandItemSlotProps,
  type CommandPaletteInjectOptions,
  type CommandPaletteSlots,
  type CommandPaletteSurfaceProps,
  injectCommandPalette,
  type ToolbarEntrySlotProps,
} from "@adapttable/angular/adapter";
import {
  ɵHlmButton as HlmButton,
  ɵHlmInput as HlmInput,
  ɵprovideTableDialogs as provideTableDialogs,
} from "@adapttable/spartan";
import { NgTemplateOutlet } from "@angular/common";
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
} from "@angular/core";
import {
  BrnDialog,
  BrnDialogContent,
  BrnDialogTitle,
} from "@spartan-ng/brain/dialog";

/** The native dialog surface; the binding keeps its keyboard and focus model. */
@Component({
  providers: [provideTableDialogs()],
  selector: "adapt-command-surface",
  imports: [NgTemplateOutlet, BrnDialog, BrnDialogContent, BrnDialogTitle],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  template: `
    <div
      brnDialog
      state="open"
      (stateChanged)="$event === 'closed' && props().onClose()"
    >
      <ng-template brnDialogContent>
        <h2
          brnDialogTitle
          style="position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0"
        >
          {{ props().label }}
        </h2>
        <section
          class="at-spartan-surface at-spartan-popover"
          data-adapttable-kit="spartan"
          [class]="props().className"
          [attr.dir]="props().dir"
          data-adapttable-part="command-palette"
        >
          <ng-container [ngTemplateOutlet]="props().children ?? null" />
        </section>
      </ng-template>
    </div>
  `,
})
class AdaptCommandSurface {
  readonly props = input.required<CommandPaletteSurfaceProps>();
}

/** The search box. @internal */
@Component({
  imports: [AdaptCommandField, HlmInput],
  selector: "adapt-command-input",
  host: { "(keydown)": "keepInside($event)" },
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <input
      adaptHlmInput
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
      style="font: inherit; width: 100%; padding: 0.5em; box-sizing: border-box"
    />
  `,
})
export class AdaptCommandInput {
  /** The combobox props the chrome computed. */
  readonly props = input.required<CommandInputSlotProps>();
  /** The input's own props. */
  protected readonly field = computed(() => this.props().inputProps);

  /** A key the palette took goes no further than the search box. */
  protected keepInside(event: KeyboardEvent): void {
    if (event.defaultPrevented) event.stopPropagation();
  }
}

/** One command. @internal */
@Component({
  imports: [HlmButton],
  selector: "adapt-command-item",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      adaptHlmButton
      type="button"
      data-adapttable-part="command-item"
      role="option"
      [id]="props().itemProps.id"
      [attr.aria-selected]="props().itemProps['aria-selected']"
      [attr.aria-disabled]="props().itemProps['aria-disabled']"
      [disabled]="props().command.disabled === true"
      [attr.data-active]="props().active ? '' : null"
      style="display: block; width: 100%; text-align: start; border: 0; background: transparent; color: inherit; font: inherit; padding: 0.4em 0.6em; cursor: pointer"
      (click)="props().itemProps.onClick()"
      (mouseenter)="props().itemProps.onMouseEnter()"
    >
      {{ props().command.label }}
    </button>
  `,
})
export class AdaptCommandItem {
  /** The row's props. */
  readonly props = input.required<CommandItemSlotProps>();
}

const SLOTS: CommandPaletteSlots = {
  Surface: AdaptCommandSurface,
  Input: AdaptCommandInput,
  Item: AdaptCommandItem,
  Empty: AdaptCommandEmpty,
};

/**
 * The live palette: it follows `injectCommandPalette` and draws the
 * chrome. A feature fills the command-palette slot with this component.
 */
@Component({
  selector: "adapt-command-palette-live",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AdaptCommandPaletteChrome],
  template: `
    <adapt-command-palette-chrome
      [commands]="palette().commands"
      [open]="palette().open"
      [onClose]="palette().close"
      [labels]="props().labels"
      [dir]="props().dir"
      [slots]="slots"
    />
  `,
})
export class AdaptCommandPaletteLive {
  /** The table's palette options. */
  readonly props = input.required<CommandPaletteInjectOptions>();
  /** The open state and the commands. */
  readonly palette = injectCommandPalette(this.props);
  /** The kit's input, rows and empty line. */
  readonly slots = SLOTS;
}

/** A toolbar control that opens the palette. */
@Component({
  imports: [HlmButton],
  selector: "adapt-command-palette-button",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (open?.(); as state) {
      <button
        adaptHlmButton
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
export class AdaptCommandPaletteButton {
  /** The toolbar's props. */
  readonly props = input.required<ToolbarEntrySlotProps>();
  /** The palette, when one is armed. */
  readonly open = inject(ADAPTTABLE_PALETTE_OPEN, { optional: true });
}
