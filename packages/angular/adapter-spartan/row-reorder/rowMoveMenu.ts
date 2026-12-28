/**
 * Native destination menu for row reorder: targets and a confirmation
 * dialog when the move policy asks for one.
 */
import {
  AdaptMenuKeys,
  AdaptPanelFocus,
  injectRowMoveMenuSession,
  type RowMoveMenuSlotProps,
} from "@adapttable/angular/adapter";
import {
  ɵHlmButton as HlmButton,
  ɵHlmPopoverLabel as HlmPopoverLabel,
  ɵprovideTablePanels as provideTablePanels,
} from "@adapttable/spartan";
import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  type ElementRef,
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
  providers: [provideTablePanels()],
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
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  template: `
    @let p = props();
    <div
      brnPopover
      [adaptHlmPopoverLabel]="p.label"
      #details="brnPopover"
      (stateChanged)="session.openChanged($event === 'open')"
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
                (click)="session.finish(confirmation.onConfirm)"
              >
                {{ confirmation.confirmLabel }}
              </button>
              <button
                adaptPanelFocus
                adaptHlmButton
                type="button"
                (click)="session.finish(confirmation.onCancel)"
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
                (click)="session.select(item.onSelect)"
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

  /** One answer to a question, however the menu closes. */
  protected readonly session = injectRowMoveMenuSession({
    props: this.props,
    close: () => {
      this.details()?.close();
    },
    trigger: () => this.trigger()?.nativeElement,
  });

  constructor() {
    afterRenderEffect(() => {
      const confirmation = this.props().confirmation;
      const el = this.details();
      if (confirmation && el) untracked(() => el.open());
    });
  }
}
