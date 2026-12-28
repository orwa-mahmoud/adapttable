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
import {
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
import { MatButtonModule } from "@angular/material/button";
import { MatDivider } from "@angular/material/divider";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatInputModule } from "@angular/material/input";

import { AdaptMaterialPopover } from "./materialPopover";
import { MENU_PANEL_STYLE, menuPopover } from "./menuPopover";

/**
 * The saved-views toolbar control.
 *
 * @internal
 */
@Component({
  imports: [
    AdaptFieldEscape,
    AdaptPanelFocus,
    AdaptMaterialPopover,
    MatButtonModule,
    MatDivider,
    MatFormFieldModule,
    MatInputModule,
  ],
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
    <div #root class="adapt-material-views-menu" style="position: relative">
      <button
        mat-button
        #trigger
        type="button"
        aria-haspopup="dialog"
        data-adapttable-part="views-button"
        class="adapt-material-views-button"
        style="flex-shrink: 0; white-space: nowrap"
        [attr.aria-expanded]="popover.open()"
        [attr.data-active]="popover.open() ? '' : null"
        (click)="popover.toggle()"
      >
        {{ l.savedViews }}
      </button>
      @if (popover.open()) {
        <adapt-material-popover
          [origin]="triggerElement()!.nativeElement"
          (dismiss)="popover.close()"
        >
          <div
            #panel
            role="dialog"
            [attr.aria-label]="l.savedViews"
            adaptPanelFocus
            data-adapttable-part="views-panel"
            class="adapt-material-views-panel"
            [style]="panelStyle"
          >
            @for (view of views()?.views() ?? []; track view.name) {
              <div
                data-adapttable-part="views-row"
                class="adapt-material-views-row"
                [style]="rowStyle"
              >
                <button
                  mat-button
                  type="button"
                  data-adapttable-part="views-item"
                  style="flex: 1 1 auto; min-width: 0; justify-content: flex-start; text-align: start"
                  class="adapt-material-views-item"
                  (click)="apply(view.name)"
                >
                  {{ view.name }}
                </button>
                <button
                  mat-button
                  type="button"
                  data-adapttable-part="views-delete"
                  class="adapt-material-views-delete"
                  [attr.aria-label]="l.deleteView + ': ' + view.name"
                  [disabled]="view.readOnly === true"
                  (click)="remove(view.name)"
                >
                  ×
                </button>
              </div>
            }
            @if (views()?.views()?.length) {
              <mat-divider
                data-adapttable-part="views-divider"
                class="adapt-material-views-divider"
                style="margin-block: 8px"
              />
            }
            @if (errorText(); as text) {
              <p
                role="alert"
                data-adapttable-part="views-error"
                style="margin: 0; color: var(--mat-sys-error, #b3261e)"
              >
                {{ text }}
              </p>
            }
            <div
              data-adapttable-part="views-save-row"
              class="adapt-material-views-save-row"
              [style]="rowStyle"
            >
              <mat-form-field appearance="outline" subscriptSizing="dynamic"
                ><input
                  #nameInput
                  matInput
                  data-adapttable-part="views-input"
                  class="adapt-material-views-input"
                  [attr.aria-label]="l.viewName"
                  [attr.placeholder]="l.viewName"
                  [value]="name()"
                  (input)="name.set($any($event.target).value)"
                  [adaptFieldEscape]="name() !== ''"
                  (fieldEscape)="name.set('')"
                  (keydown.enter)="saveOnEnter($event)"
              /></mat-form-field>
              <button
                mat-button
                type="button"
                data-adapttable-part="views-save"
                class="adapt-material-views-save"
                [disabled]="trimmed() === ''"
                (click)="save()"
              >
                {{ l.saveView }}
              </button>
            </div>
          </div>
        </adapt-material-popover>
      }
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
  private readonly root = viewChild<ElementRef<HTMLElement>>("root");
  protected readonly triggerElement = viewChild<
    unknown,
    ElementRef<HTMLElement>
  >("trigger", { read: ElementRef });
  private readonly nameInput =
    viewChild<ElementRef<HTMLInputElement>>("nameInput");
  private readonly panel = viewChild<ElementRef<HTMLElement>>("panel");
  protected readonly popover = menuPopover(
    {
      root: () => this.root()?.nativeElement,
      trigger: () => this.triggerElement()?.nativeElement,
      panel: () => this.panel()?.nativeElement,
    },
    this.injector
  );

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
    this.triggerElement()?.nativeElement.focus();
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
