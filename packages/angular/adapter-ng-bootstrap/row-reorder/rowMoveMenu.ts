/**
 * Native destination menu for row reorder: targets and a confirmation
 * dialog when the move policy asks for one.
 */
import {
  AdaptPanelFocus,
  restoreFocusSoon,
  type RowMoveMenuSlotProps,
} from "@adapttable/angular/adapter";
import { ɵbootstrapPopperOptions as bootstrapPopperOptions } from "@adapttable/ng-bootstrap";
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  effect,
  type ElementRef,
  inject,
  Injector,
  input,
  viewChild,
} from "@angular/core";
import {
  NgbDropdown,
  NgbDropdownButtonItem,
  NgbDropdownItem,
  NgbDropdownMenu,
  NgbDropdownToggle,
} from "@ng-bootstrap/ng-bootstrap/dropdown";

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
  imports: [
    AdaptPanelFocus,
    NgbDropdown,
    NgbDropdownMenu,
    NgbDropdownButtonItem,
    NgbDropdownItem,
    NgbDropdownToggle,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  template: `
    @let p = props();
    <div
      ngbDropdown
      [popperOptions]="popperOptions"
      autoClose="outside"
      #details="ngbDropdown"
      (openChange)="openChanged($event)"
      data-adapttable-part="row-move-menu"
      style="display: inline-block; position: relative"
    >
      <button
        type="button"
        ngbDropdownToggle
        class="btn btn-outline-secondary btn-sm"
        #trigger
        [attr.aria-label]="p.label"
        data-adapttable-part="row-move-menu-trigger"
        [style]="triggerStyle"
      >
        ⋮
      </button>
      <div
        ngbDropdownMenu
        [attr.role]="p.confirmation ? null : 'menu'"
        [attr.aria-label]="p.confirmation ? null : p.label"
        data-adapttable-part="row-move-menu-content"
        style="min-width: 12rem; padding: 0.5rem"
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
              class="btn btn-outline-secondary btn-sm"
              type="button"
              (click)="finish(confirmation.onConfirm)"
            >
              {{ confirmation.confirmLabel }}
            </button>
            <button
              adaptPanelFocus
              class="btn btn-outline-secondary btn-sm"
              type="button"
              (click)="finish(confirmation.onCancel)"
            >
              {{ confirmation.cancelLabel }}
            </button>
          </div>
        } @else {
          @for (item of p.items; track item.id) {
            <button
              class="dropdown-item"
              ngbDropdownItem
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
    </div>
  `,
})
export class AdaptRowMoveMenu {
  protected readonly popperOptions = bootstrapPopperOptions;
  /** Menu label, targets and optional confirmation. */
  readonly props = input.required<RowMoveMenuSlotProps>();

  protected readonly triggerStyle = {
    ...REORDER_BUTTON,
    cursor: "pointer",
    listStyle: "none",
  };

  private readonly details = viewChild(NgbDropdown);
  private readonly trigger = viewChild<ElementRef<HTMLElement>>("trigger");

  private readonly injector = inject(Injector);
  /** The question already answered, until the menu opens again. */
  private answered: RowMoveMenuSlotProps["confirmation"];

  constructor() {
    effect(() => {
      const confirmation = this.props().confirmation;
      if (confirmation) this.details()?.open();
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
    this.details()?.close();
    const trigger = this.trigger()?.nativeElement ?? null;
    queueMicrotask(() => {
      restoreFocusSoon(trigger);
    });
  }
}
