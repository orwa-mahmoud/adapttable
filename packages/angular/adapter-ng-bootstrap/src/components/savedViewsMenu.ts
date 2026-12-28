/**
 * The saved-views menu: a button and a panel listing the saved views —
 * click one to apply it, or delete it — above a row that saves the table's
 * current state under a name.
 */
import {
  injectSavedViews,
  type SavedViewsControllerOptions,
  type SavedViewsState,
} from "@adapttable/angular";
import {
  AdaptComposingKeys,
  AdaptFieldEscape,
  isComposingKey,
  keepFocusNear,
  savedViewsErrorText,
  type SavedViewsSlotProps,
} from "@adapttable/angular/adapter";
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  type ElementRef,
  inject,
  Injector,
  input,
  type OnInit,
  signal,
  viewChild,
} from "@angular/core";
import {
  NgbDropdown,
  NgbDropdownMenu,
  NgbDropdownToggle,
} from "@ng-bootstrap/ng-bootstrap/dropdown";

import { bootstrapPopperOptions } from "./bootstrapPositioning";
import { closeOnKeyboardClick } from "./keyboardClick";

/**
 * The saved-views toolbar control.
 *
 * @internal
 */
@Component({
  selector: "adapt-saved-views-menu",
  imports: [
    AdaptComposingKeys,
    AdaptFieldEscape,
    NgbDropdown,
    NgbDropdownMenu,
    NgbDropdownToggle,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    @media (max-width: 767px) {
      button[data-adapttable-part="views-delete"] {
        min-inline-size: 44px;
        min-block-size: 44px;
      }
    }
  `,
  template: `
    @let l = props().labels;
    <div
      #root
      ngbDropdown
      [popperOptions]="popperOptions"
      [placement]="['bottom-end', 'bottom-start', 'top-end', 'top-start']"
      autoClose="outside"
      (openChange)="menuOpen.set($event)"
      data-ng-bootstrap-part="views-menu"
      style="position: relative"
    >
      <button
        class="btn btn-outline-secondary btn-sm"
        #trigger
        ngbDropdownToggle
        type="button"
        aria-haspopup="dialog"
        data-adapttable-part="views-button"
        data-ng-bootstrap-part="views-button"
        style="flex-shrink: 0; white-space: nowrap"
        [attr.aria-expanded]="popover.open()"
        [attr.data-active]="popover.open() ? '' : null"
      >
        {{ l.savedViews }}
      </button>
      <div ngbDropdownMenu>
        @if (popover.open()) {
          <div
            adaptComposingKeys
            #panel
            role="dialog"
            [attr.aria-label]="l.savedViews"
            data-adapttable-part="views-panel"
            data-ng-bootstrap-part="views-panel"
            [style]="panelStyle"
          >
            @for (view of views()?.views() ?? []; track view.name) {
              <div
                data-adapttable-part="views-row"
                data-ng-bootstrap-part="views-row"
                [style]="rowStyle"
              >
                <button
                  class="btn btn-outline-secondary btn-sm"
                  type="button"
                  data-adapttable-part="views-item"
                  style="flex: 1 1 auto; min-width: 0; justify-content: flex-start; text-align: start"
                  data-ng-bootstrap-part="views-item"
                  (click)="apply(view.name)"
                >
                  {{ view.name }}
                </button>
                <button
                  class="btn btn-outline-secondary btn-sm"
                  type="button"
                  data-adapttable-part="views-delete"
                  data-ng-bootstrap-part="views-delete"
                  [attr.aria-label]="l.deleteView + ': ' + view.name"
                  [disabled]="view.readOnly === true"
                  (click)="remove(view.name)"
                >
                  ×
                </button>
              </div>
            }
            @if (views()?.views()?.length) {
              <hr
                class="dropdown-divider"
                data-adapttable-part="views-divider"
                data-ng-bootstrap-part="views-divider"
              />
            }
            @if (errorText(); as text) {
              <p
                role="alert"
                data-adapttable-part="views-error"
                style="margin: 0; color: var(--bs-danger, #dc3545)"
              >
                {{ text }}
              </p>
            }
            <div
              data-adapttable-part="views-save-row"
              data-ng-bootstrap-part="views-save-row"
              [style]="rowStyle"
            >
              <input
                #nameInput
                class="form-control form-control-sm"
                data-adapttable-part="views-input"
                data-ng-bootstrap-part="views-input"
                [attr.aria-label]="l.viewName"
                [attr.placeholder]="l.viewName"
                [value]="name()"
                (input)="name.set($any($event.target).value)"
                [adaptFieldEscape]="name() !== ''"
                (fieldEscape)="name.set('')"
                (keydown.enter)="saveOnEnter($event)"
              />
              <button
                class="btn btn-outline-secondary btn-sm"
                type="button"
                data-adapttable-part="views-save"
                data-ng-bootstrap-part="views-save"
                style="flex: none; white-space: nowrap"
                [disabled]="trimmed() === ''"
                (click)="save()"
              >
                {{ l.saveView }}
              </button>
            </div>
          </div>
        }
      </div>
    </div>
  `,
})
export class AdaptSavedViewsMenu implements OnInit {
  protected readonly popperOptions = bootstrapPopperOptions;
  /** The slot's props. */
  readonly props =
    input.required<SavedViewsSlotProps<SavedViewsControllerOptions>>();

  protected readonly panelStyle = {
    "max-height": "min(70vh, 32rem)",
    "overflow-y": "auto",
    border: "0",
    padding: "0.75rem",
  };
  protected readonly rowStyle = {
    display: "flex",
    "align-items": "center",
    gap: "6px",
  };
  protected readonly name = signal("");
  protected readonly trimmed = computed(() => this.name().trim());
  /** The views, once the props say where they are kept. */
  protected readonly views = signal<SavedViewsState | undefined>(undefined);
  /** Said in the menu while the last change to the views was not kept. */
  protected readonly errorText = computed(() =>
    savedViewsErrorText(this.views()?.error(), this.props().labels)
  );

  private readonly injector = inject(Injector);
  protected readonly menuOpen = signal(false);
  private readonly nameInput =
    viewChild<ElementRef<HTMLInputElement>>("nameInput");
  private readonly dropdown = viewChild(NgbDropdown);
  private readonly root = viewChild<ElementRef<HTMLElement>>("root");

  constructor() {
    closeOnKeyboardClick(
      this.menuOpen,
      () => [this.root()?.nativeElement],
      () => {
        this.dropdown()?.close();
      }
    );
  }
  private readonly trigger = viewChild<ElementRef<HTMLElement>>("trigger");
  protected readonly popover = {
    open: this.menuOpen.asReadonly(),
    toggle: (): void => this.dropdown()?.toggle(),
    close: (): void => this.dropdown()?.close(),
  };

  /** Open the views where the props say they are kept. */
  ngOnInit(): void {
    this.views.set(
      injectSavedViews(
        computed(() => ({ ...this.props().options, injector: this.injector }))
      )
    );
  }

  protected apply(name: string): void {
    this.views()?.apply(name);
    this.popover.close();
    // The pressed view goes away with the panel.
    this.trigger()?.nativeElement.focus();
  }

  protected remove(name: string): void {
    keepFocusNear("views-panel", this.injector);
    this.views()?.remove(name);
  }

  /** Enter saves, except where it picks a word in an input method. */
  protected saveOnEnter(event: Event): void {
    if (isComposingKey(event)) return;
    event.preventDefault();
    if (this.trimmed() !== "") this.save();
  }

  protected save(): void {
    this.views()?.save(this.trimmed());
    this.name.set("");
    this.nameInput()?.nativeElement.focus();
  }
}
