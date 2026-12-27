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
  AdaptPanelFocus,
  isComposingKey,
  keepFocusNear,
  savedViewsErrorText,
  type SavedViewsSlotProps,
} from "@adapttable/angular/adapter";
import {
  afterRenderEffect,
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
  BsDropdownDirective,
  BsDropdownMenuDirective,
} from "ngx-bootstrap/dropdown";

import {
  AdaptDialogToggle,
  injectBootstrapOverlayContainer,
} from "./bootstrapOverlay";
import { directionOf, followBootstrapPane } from "./bootstrapPopoverGeometry";
import { keepRemovedContentInside } from "./removedContent";

/**
 * The saved-views toolbar control.
 *
 * @internal
 */
@Component({
  selector: "adapt-saved-views-menu",
  imports: [
    AdaptComposingKeys,
    AdaptDialogToggle,
    AdaptFieldEscape,
    AdaptPanelFocus,
    BsDropdownDirective,
    BsDropdownMenuDirective,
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
      #menu="bs-dropdown"
      dropdown
      [isAnimated]="false"
      [container]="overlayContainer()"
      [autoClose]="true"
      [insideClick]="true"
      (isOpenChange)="menuOpen.set($event)"
      data-ngx-bootstrap-part="views-menu"
      style="position: relative"
    >
      <button
        class="btn btn-outline-secondary btn-sm"
        #trigger
        adaptDialogToggle
        type="button"
        data-adapttable-part="views-button"
        data-ngx-bootstrap-part="views-button"
        style="flex-shrink: 0; white-space: nowrap"
        [attr.aria-expanded]="popover.open()"
        [attr.data-active]="popover.open() ? '' : null"
      >
        {{ l.savedViews }}
      </button>
      <div
        class="dropdown-menu"
        *dropdownMenu
        (keydown.escape)="
          $event.preventDefault();
          $event.stopPropagation();
          menu.hide();
          trigger.focus()
        "
      >
        @if (popover.open()) {
          <div
            adaptComposingKeys
            #panel
            role="dialog"
            [attr.aria-label]="l.savedViews"
            adaptPanelFocus
            (click)="keepRemovedContentInside($event)"
            data-adapttable-part="views-panel"
            data-ngx-bootstrap-part="views-panel"
            [style]="panelStyle"
          >
            @for (view of views()?.views() ?? []; track view.name) {
              <div
                data-adapttable-part="views-row"
                data-ngx-bootstrap-part="views-row"
                [style]="rowStyle"
              >
                <button
                  class="btn btn-outline-secondary btn-sm"
                  type="button"
                  data-adapttable-part="views-item"
                  style="flex: 1 1 auto; min-width: 0; justify-content: flex-start; text-align: start"
                  data-ngx-bootstrap-part="views-item"
                  (click)="apply(view.name)"
                >
                  {{ view.name }}
                </button>
                <button
                  class="btn btn-outline-secondary btn-sm"
                  type="button"
                  data-adapttable-part="views-delete"
                  data-ngx-bootstrap-part="views-delete"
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
                data-ngx-bootstrap-part="views-divider"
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
              data-ngx-bootstrap-part="views-save-row"
              [style]="rowStyle"
            >
              <input
                #nameInput
                class="form-control form-control-sm"
                data-adapttable-part="views-input"
                data-ngx-bootstrap-part="views-input"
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
                data-ngx-bootstrap-part="views-save"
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
  protected readonly overlayContainer = injectBootstrapOverlayContainer();
  /** The slot's props. */
  readonly props =
    input.required<SavedViewsSlotProps<SavedViewsControllerOptions>>();

  protected readonly panelStyle = {
    "max-inline-size": "100%",
    "box-sizing": "border-box",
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
  private readonly nameInput =
    viewChild<ElementRef<HTMLInputElement>>("nameInput");
  private readonly panel = viewChild<ElementRef<HTMLElement>>("panel");
  private readonly trigger = viewChild<ElementRef<HTMLElement>>("trigger");
  protected readonly menuOpen = signal(false);
  protected readonly keepRemovedContentInside: (event: MouseEvent) => void =
    keepRemovedContentInside;
  private readonly dropdown = viewChild(BsDropdownDirective);
  protected readonly popover = {
    open: this.menuOpen.asReadonly(),
    toggle: (): void => this.dropdown()?.toggle(),
    close: (): void => this.dropdown()?.hide(),
  };

  constructor() {
    afterRenderEffect((cleanup) => {
      const pane =
        this.panel()?.nativeElement.closest<HTMLElement>(".dropdown-menu");
      const anchor = this.trigger()?.nativeElement;
      if (!this.menuOpen() || !pane || !anchor) return;
      cleanup(followBootstrapPane(pane, { anchor, dir: directionOf(anchor) }));
    });
  }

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
