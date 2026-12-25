// Generated from the ng-bootstrap kit's file by scripts/angular-bootstrap-shared.mjs. Edit that one.
/**
 * The command palette and its toolbar button, drawn with native controls.
 */
import {
  AdaptBootstrapCommandInput,
  AdaptBootstrapCommandItem,
  AdaptCommandEmpty,
  AdaptCommandPaletteChrome,
  ADAPTTABLE_PALETTE_OPEN,
  type CommandPaletteInjectOptions,
  type CommandPaletteSlots,
  type CommandPaletteSurfaceProps,
  injectCommandPalette,
  type ToolbarEntrySlotProps,
} from "@adapttable/angular/adapter";
import { ɵbootstrapModal as bootstrapModal } from "@adapttable/ngx-bootstrap";
import { NgTemplateOutlet } from "@angular/common";
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  input,
  type TemplateRef,
  viewChild,
} from "@angular/core";

let nextPaletteId = 0;

/** The ngx-bootstrap dialog surface; the binding keeps its keyboard and focus model. */
@Component({
  selector: "adapt-command-surface",
  imports: [NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  template: `
    <ng-template #content>
      <div
        class="dropdown-menu show"
        style="position: static; inline-size: 100%; --bs-dropdown-border-width: 0"
        [attr.aria-label]="props().label"
        [class]="props().className"
        [attr.dir]="props().dir"
        data-adapttable-part="command-palette"
      >
        <span class="visually-hidden" [id]="titleId">{{ props().label }}</span>
        <ng-container [ngTemplateOutlet]="props().children ?? null" />
      </div>
    </ng-template>
  `,
})
class AdaptCommandSurface {
  readonly props = input.required<CommandPaletteSurfaceProps>();
  protected readonly titleId = `adapt-ngx-bootstrap-command-${nextPaletteId++}`;
  private readonly content =
    viewChild.required<TemplateRef<unknown>>("content");
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  constructor() {
    bootstrapModal({
      open: () => true,
      content: () => this.content(),
      container: () => this.element.nativeElement,
      titleId: this.titleId,
      dir: () => this.props().dir ?? "ltr",
      onClose: () => this.props().onClose(),
    });
  }
}

const SLOTS: CommandPaletteSlots = {
  Surface: AdaptCommandSurface,
  Input: AdaptBootstrapCommandInput,
  Item: AdaptBootstrapCommandItem,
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
export class AdaptCommandPaletteButton {
  /** The toolbar's props. */
  readonly props = input.required<ToolbarEntrySlotProps>();
  /** The palette, when one is armed. */
  readonly open = inject(ADAPTTABLE_PALETTE_OPEN, { optional: true });
}
