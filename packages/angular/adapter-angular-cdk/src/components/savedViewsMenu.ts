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
  AdaptFieldEscape,
  AdaptPanelFocus,
  isComposingKey,
  keepFocusNear,
  savedViewsErrorText,
  type SavedViewsSlotProps,
} from "@adapttable/angular/adapter";
import { A11yModule } from "@angular/cdk/a11y";
import { Directionality } from "@angular/cdk/bidi";
import { CdkConnectedOverlay, OverlayModule } from "@angular/cdk/overlay";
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

import { MENU_PANEL_STYLE, menuPopover } from "./menuPopover";

/**
 * The saved-views toolbar control.
 *
 * @internal
 */
@Component({
  imports: [AdaptFieldEscape, AdaptPanelFocus, OverlayModule, A11yModule],
  selector: "adapt-saved-views-menu",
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
    <div #root data-adapttable-part="views-menu" style="position: relative">
      <button
        cdkMonitorElementFocus
        data-adapttable-cdk-control
        #trigger
        cdkOverlayOrigin
        #origin="cdkOverlayOrigin"
        type="button"
        aria-haspopup="dialog"
        data-adapttable-part="views-button"
        style="flex-shrink: 0; white-space: nowrap"
        [attr.aria-expanded]="popover.open()"
        [attr.data-active]="popover.open() ? '' : null"
        (click)="popover.toggle()"
      >
        {{ l.savedViews }}
      </button>
      <ng-template
        cdkConnectedOverlay
        [cdkConnectedOverlayOrigin]="origin"
        [cdkConnectedOverlayOpen]="popover.open()"
        (detach)="popover.close()"
        [cdkConnectedOverlayHasBackdrop]="false"
        [cdkConnectedOverlayDisableClose]="true"
        [cdkConnectedOverlayViewportMargin]="8"
        [cdkConnectedOverlayPush]="true"
        cdkConnectedOverlayPanelClass="adapt-cdk-overlay"
      >
        <div
          #panel
          role="dialog"
          [attr.aria-label]="l.savedViews"
          adaptPanelFocus
          class="adapt-cdk-surface"
          data-adapttable-part="views-panel"
          [style]="panelStyle"
        >
          @for (view of views()?.views() ?? []; track view.name) {
            <div data-adapttable-part="views-row" [style]="rowStyle">
              <button
                cdkMonitorElementFocus
                data-adapttable-cdk-control
                type="button"
                data-adapttable-part="views-item"
                style="flex: 1 1 auto; min-width: 0; justify-content: flex-start; text-align: start"
                (click)="apply(view.name)"
              >
                {{ view.name }}
              </button>
              <button
                cdkMonitorElementFocus
                data-adapttable-cdk-control
                type="button"
                data-adapttable-part="views-delete"
                [attr.aria-label]="l.deleteView + ': ' + view.name"
                [disabled]="view.readOnly === true"
                (click)="remove(view.name)"
              >
                ×
              </button>
            </div>
          }
          @if (views()?.views()?.length) {
            <hr data-adapttable-part="views-divider" />
          }
          @if (errorText(); as text) {
            <p
              role="alert"
              data-adapttable-part="views-error"
              style="margin: 0; color: var(--adapt-cdk-danger, color-mix(in srgb, #d92d20 75%, CanvasText))"
            >
              {{ text }}
            </p>
          }
          <div data-adapttable-part="views-save-row" [style]="rowStyle">
            <input
              #nameInput
              cdkMonitorElementFocus
              data-adapttable-cdk-control
              data-adapttable-part="views-input"
              [attr.aria-label]="l.viewName"
              [attr.placeholder]="l.viewName"
              [value]="name()"
              (input)="name.set($any($event.target).value)"
              [adaptFieldEscape]="name() !== ''"
              (fieldEscape)="name.set('')"
              (keydown.enter)="saveOnEnter($event)"
            />
            <button
              cdkMonitorElementFocus
              data-adapttable-cdk-control
              type="button"
              data-adapttable-part="views-save"
              [disabled]="trimmed() === ''"
              (click)="save()"
            >
              {{ l.saveView }}
            </button>
          </div>
        </div>
      </ng-template>
    </div>
  `,
})
export class AdaptSavedViewsMenu implements OnInit {
  /** The slot's props. */
  readonly props =
    input.required<SavedViewsSlotProps<SavedViewsControllerOptions>>();

  protected readonly panelStyle = MENU_PANEL_STYLE;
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
  private readonly direction = inject(Directionality);
  private readonly connectedOverlay = viewChild(CdkConnectedOverlay);
  private readonly root = viewChild<ElementRef<HTMLElement>>("root");
  private readonly trigger = viewChild<ElementRef<HTMLElement>>("trigger");
  private readonly nameInput =
    viewChild<ElementRef<HTMLInputElement>>("nameInput");
  private readonly panel = viewChild<ElementRef<HTMLElement>>("panel");
  protected readonly popover = menuPopover(
    {
      root: () => this.root()?.nativeElement,
      trigger: () => this.trigger()?.nativeElement,
      panel: () => this.panel()?.nativeElement,
    },
    this.injector
  );

  constructor() {
    // An open overlay follows the writing direction.
    afterRenderEffect(() => {
      this.direction.valueSignal();
      if (!this.popover.open()) return;
      const overlay = this.connectedOverlay()?.overlayRef;
      if (!overlay) return;
      overlay.setDirection(this.direction);
      overlay.updatePosition();
    });
  }

  /** Open the views where the props say they are kept, once they are bound. */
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
