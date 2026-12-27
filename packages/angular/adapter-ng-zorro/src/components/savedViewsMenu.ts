/**
 * The saved-views menu: a button and a panel listing the saved views —
 * click one to apply it, or delete it — above a row that saves the table's
 * current state under a name.
 */
import {
  type Direction,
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
  ElementRef,
  inject,
  Injector,
  input,
  type OnInit,
  signal,
  viewChild,
} from "@angular/core";
import { NzButtonModule } from "ng-zorro-antd/button";
import { NzCardModule } from "ng-zorro-antd/card";
import { NzDividerModule } from "ng-zorro-antd/divider";
import { NzInputModule } from "ng-zorro-antd/input";
import { NzPopoverDirective, NzPopoverModule } from "ng-zorro-antd/popover";
import { NzTypographyModule } from "ng-zorro-antd/typography";

import { MENU_PANEL_STYLE, menuPopover } from "./menuPopover";
import { keepPopoverInViewport, OVERLAY_Z } from "./overlayPlacement";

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
    AdaptPanelFocus,
    NzButtonModule,
    NzCardModule,
    NzDividerModule,
    NzInputModule,
    NzPopoverModule,
    NzTypographyModule,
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
    <div #root style="position: relative">
      <button
        nz-button
        #trigger
        nz-popover
        [nzPopoverTrigger]="null"
        [nzPopoverVisible]="popover.open()"
        (nzPopoverVisibleChange)="popover.visibleChange($event)"
        [nzPopoverBackdrop]="false"
        [nzPopoverContent]="content"
        [nzPopoverPlacement]="
          direction() === 'rtl'
            ? ['bottomLeft', 'bottomRight', 'topLeft', 'topRight']
            : ['bottomRight', 'bottomLeft', 'topRight', 'topLeft']
        "
        [nzPopoverOverlayStyle]="overlayStyle"
        type="button"
        aria-haspopup="dialog"
        data-adapttable-part="views-button"
        style="flex-shrink: 0; white-space: nowrap"
        [attr.aria-expanded]="popover.open()"
        [attr.data-active]="popover.open() ? '' : null"
        (click)="popover.toggle()"
      >
        <span>{{ l.savedViews }} </span>
      </button>
      <ng-template #content>
        @if (popover.open()) {
          <div
            adaptComposingKeys
            #panel
            role="dialog"
            [attr.aria-label]="l.savedViews"
            adaptPanelFocus
            data-adapttable-part="views-panel"
            [dir]="direction()"
            [style]="panelStyle"
          >
            @for (view of views()?.views() ?? []; track view.name) {
              <div data-adapttable-part="views-row" [style]="rowStyle">
                <button
                  nz-button
                  type="button"
                  data-adapttable-part="views-item"
                  style="flex: 1 1 auto; min-width: 0; justify-content: flex-start; text-align: start"
                  (click)="apply(view.name)"
                >
                  <span>{{ view.name }} </span>
                </button>
                <button
                  nz-button
                  type="button"
                  data-adapttable-part="views-delete"
                  [attr.aria-label]="l.deleteView + ': ' + view.name"
                  [disabled]="view.readOnly === true"
                  (click)="remove(view.name)"
                >
                  <span>× </span>
                </button>
              </div>
            }
            @if (views()?.views()?.length) {
              <nz-divider data-adapttable-part="views-divider" />
            }
            @if (errorText(); as text) {
              <span
                nz-typography
                nzType="danger"
                role="alert"
                data-adapttable-part="views-error"
                style="display: block"
                >{{ text }}</span
              >
            }
            <div data-adapttable-part="views-save-row" [style]="rowStyle">
              <input
                #nameInput
                nz-input
                data-adapttable-part="views-input"
                [style]="inputStyle"
                [attr.aria-label]="l.viewName"
                [attr.placeholder]="l.viewName"
                [value]="name()"
                (input)="name.set($any($event.target).value)"
                [adaptFieldEscape]="name() !== ''"
                (fieldEscape)="name.set('')"
                (keydown.enter)="saveOnEnter($event)"
              />
              <button
                nz-button
                type="button"
                data-adapttable-part="views-save"
                [disabled]="trimmed() === ''"
                (click)="save()"
              >
                <span>{{ l.saveView }} </span>
              </button>
            </div>
          </div>
        }
      </ng-template>
    </div>
  `,
})
export class AdaptSavedViewsMenu implements OnInit {
  /** The slot's props. */
  readonly props =
    input.required<SavedViewsSlotProps<SavedViewsControllerOptions>>();

  protected readonly panelStyle = MENU_PANEL_STYLE;
  protected readonly overlayStyle = { zIndex: String(OVERLAY_Z) };
  protected readonly direction = signal<Direction>("ltr");
  protected readonly rowStyle = {
    display: "flex",
    "align-items": "center",
    gap: "6px",
  };
  /** The input's intrinsic size would set the panel wider than a phone. */
  protected readonly inputStyle = {
    flex: "1 1 10rem",
    "inline-size": "10rem",
    "min-inline-size": "0",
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
  private readonly root = viewChild<ElementRef<HTMLElement>>("root");
  private readonly trigger = viewChild<
    ElementRef<HTMLElement>,
    ElementRef<HTMLElement>
  >("trigger", {
    read: ElementRef,
  });
  private readonly panel = viewChild<ElementRef<HTMLElement>>("panel");
  protected readonly popover = menuPopover(
    {
      root: () => this.root()?.nativeElement,
      trigger: () => this.trigger()?.nativeElement,
      panel: () => this.panel()?.nativeElement,
    },
    this.injector
  );

  private readonly popoverDirective = viewChild.required(NzPopoverDirective);

  constructor() {
    keepPopoverInViewport(this.popoverDirective, () => this.popover.open());
    afterRenderEffect(() => {
      const root = this.root()?.nativeElement;
      this.direction.set(
        root?.closest<HTMLElement>("[dir]")?.dir === "rtl" ? "rtl" : "ltr"
      );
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
