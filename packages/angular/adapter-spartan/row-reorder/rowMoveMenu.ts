/**
 * Native destination menu for row reorder: targets and a confirmation
 * dialog when the move policy asks for one.
 */
import {
  AdaptMenuKeys,
  AdaptPanelFocus,
  restoreFocusSoon,
  type RowMoveMenuSlotProps,
} from "@adapttable/angular/adapter";
import {
  ɵHlmButton as HlmButton,
  ɵHlmPopoverLabel as HlmPopoverLabel,
} from "@adapttable/spartan";
import {
  afterNextRender,
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  effect,
  type ElementRef,
  inject,
  Injector,
  input,
  untracked,
  viewChild,
} from "@angular/core";
import {
  BrnPopover,
  BrnPopoverContent,
  BrnPopoverTrigger,
} from "@spartan-ng/brain/popover";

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
    AdaptMenuKeys,
    AdaptPanelFocus,
    HlmButton,
    BrnPopover,
    BrnPopoverContent,
    BrnPopoverTrigger,
    HlmPopoverLabel,
  ],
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
  host: { style: "display: contents" },
  template: `
    @let p = props();
    <div
      brnPopover
      [adaptHlmPopoverLabel]="p.label"
      #details="brnPopover"
      (stateChanged)="openChanged($event === 'open')"
      data-adapttable-part="row-move-menu"
      style="display: inline-block; position: relative"
    >
      <button
        adaptHlmButton
        brnPopoverTrigger
        #trigger
        [attr.aria-label]="p.label"
        data-adapttable-part="row-move-menu-trigger"
        [style]="triggerStyle"
      >
        ⋮</button
      ><ng-template brnPopoverContent>
        <div
          [attr.role]="p.confirmation ? null : 'menu'"
          [attr.aria-label]="p.confirmation ? null : p.label"
          class="at-spartan-surface at-spartan-popover"
          data-adapttable-kit="spartan"
          data-adapttable-part="row-move-menu-content"
          adaptMenuKeys
          adaptPanelFocus
        >
          @if (p.confirmation; as confirmation) {
            <div
              role="alertdialog"
              [attr.aria-label]="confirmation.title"
              data-adapttable-part="row-move-confirmation"
            >
              <strong>{{ confirmation.title }}</strong>
              <p>{{ confirmation.description }}</p>
              <button
                adaptHlmButton
                type="button"
                (click)="finish(confirmation.onConfirm)"
              >
                {{ confirmation.confirmLabel }}
              </button>
              <button
                adaptPanelFocus
                adaptHlmButton
                type="button"
                (click)="finish(confirmation.onCancel)"
              >
                {{ confirmation.cancelLabel }}
              </button>
            </div>
          } @else {
            @for (item of p.items; track item.id) {
              <button
                adaptHlmButton
                type="button"
                role="menuitem"
                [disabled]="item.disabled"
                [attr.title]="item.disabledReason ?? null"
                data-adapttable-part="row-move-menu-item"
                style="display: block; width: 100%; min-height: 2.75rem; text-align: start"
                (click)="select(item.onSelect)"
              >
                {{ item.label }}
              </button>
            }
          }
        </div>
      </ng-template>
    </div>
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

  private readonly details = viewChild<BrnPopover>("details");
  private readonly trigger = viewChild<ElementRef<HTMLElement>>("trigger");

  private readonly injector = inject(Injector);
  /** The question already answered, until the menu opens again. */
  private answered: RowMoveMenuSlotProps["confirmation"];

  constructor() {
    afterRenderEffect(() => {
      const confirmation = this.props().confirmation;
      const el = this.details();
      if (confirmation && el) untracked(() => el.open());
    });
    effect((onCleanup) => {
      const confirmation = this.props().confirmation;
      if (!confirmation) return;
      const onKeyDown = (event: KeyboardEvent) => {
        if (event.key !== "Escape") return;
        event.preventDefault();
        this.finish(confirmation.onCancel);
      };
      document.addEventListener("keydown", onKeyDown);
      onCleanup(() => {
        document.removeEventListener("keydown", onKeyDown);
      });
    });
  }

  /** Move to a chosen destination: the menu stays only to ask about it. */
  protected select(action: () => void): void {
    action();
    afterNextRender(
      () => {
        if (!this.props().confirmation) this.finish(() => undefined);
      },
      { injector: this.injector }
    );
  }

  /** A question the menu closes on, as a press outside it does, is answered no. */
  protected openChanged(open: boolean): void {
    const { confirmation } = this.props();
    if (open) this.answered = undefined;
    else if (confirmation && confirmation !== this.answered) {
      this.answered = confirmation;
      confirmation.onCancel();
    }
  }

  protected finish(action: () => void): void {
    const { confirmation } = this.props();
    if (!confirmation || confirmation !== this.answered) {
      this.answered = confirmation;
      action();
    }
    const details = this.details();
    details?.close();
    const trigger = this.trigger()?.nativeElement ?? null;
    queueMicrotask(() => {
      restoreFocusSoon(trigger);
    });
  }
}
