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
  BrnPopoverContent,
  BrnPopoverTrigger,
} from "@spartan-ng/brain/popover";

import { HlmButton, HlmInput, HlmSeparator } from "../helm/controls";
import { HlmPopover, HlmPopoverLabel } from "../helm/popover";
import { provideTablePanels } from "../helm/tableOverlays";
import { MENU_PANEL_STYLE, menuPopover } from "./menuPopover";

/**
 * The saved-views toolbar control.
 *
 * @internal
 */
@Component({
  imports: [
    AdaptComposingKeys,
    AdaptFieldEscape,
    HlmPopover,
    HlmPopoverLabel,
    BrnPopoverContent,
    BrnPopoverTrigger,
    HlmButton,
    HlmInput,
    HlmSeparator,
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
  providers: [provideTablePanels()],
  template: `
    @let l = props().labels;
    <div
      adaptHlmPopover
      [align]="'end'"
      [adaptHlmPopoverLabel]="l.savedViews"
      [state]="popover.open() ? 'open' : 'closed'"
      (stateChanged)="popover.setOpen($event === 'open')"
      data-spartan-part="views-menu"
      style="position: relative"
    >
      <button
        adaptHlmButton
        #trigger
        brnPopoverTrigger
        type="button"
        aria-haspopup="dialog"
        data-adapttable-part="views-button"
        data-spartan-part="views-button"
        style="flex-shrink: 0; white-space: nowrap"
        [attr.aria-expanded]="popover.open()"
        [attr.data-active]="popover.open() ? '' : null"
      >
        {{ l.savedViews }}
      </button>
      <ng-template brnPopoverContent>
        <div
          adaptComposingKeys
          #panel
          class="at-spartan-surface at-spartan-popover"
          data-adapttable-kit="spartan"
          data-adapttable-part="views-panel"
          data-spartan-part="views-panel"
          [style]="panelStyle()"
        >
          @for (view of views()?.views() ?? []; track view.name) {
            <div
              data-adapttable-part="views-row"
              data-spartan-part="views-row"
              [style]="rowStyle"
            >
              <button
                adaptHlmButton
                type="button"
                data-adapttable-part="views-item"
                style="flex: 1 1 auto; min-width: 0; justify-content: flex-start; text-align: start"
                data-spartan-part="views-item"
                (click)="apply(view.name)"
              >
                {{ view.name }}
              </button>
              <button
                adaptHlmButton
                type="button"
                data-adapttable-part="views-delete"
                data-spartan-part="views-delete"
                [attr.aria-label]="l.deleteView + ': ' + view.name"
                [disabled]="view.readOnly === true"
                (click)="remove(view.name)"
              >
                ×
              </button>
            </div>
          }
          @if (views()?.views()?.length) {
            <div
              adaptHlmSeparator
              data-adapttable-part="views-divider"
              data-spartan-part="views-divider"
            ></div>
          }
          @if (errorText(); as text) {
            <p
              role="alert"
              data-adapttable-part="views-error"
              style="margin: 0; color: var(--at-spartan-destructive)"
            >
              {{ text }}
            </p>
          }
          <div
            data-adapttable-part="views-save-row"
            data-spartan-part="views-save-row"
            [style]="rowStyle"
            style="flex-wrap: wrap"
          >
            <input
              #nameInput
              adaptHlmInput
              data-adapttable-part="views-input"
              data-spartan-part="views-input"
              style="flex: 1 1 120px; min-inline-size: 120px"
              [attr.aria-label]="l.viewName"
              [attr.placeholder]="l.viewName"
              [value]="name()"
              (input)="name.set($any($event.target).value)"
              [adaptFieldEscape]="name() !== ''"
              (fieldEscape)="name.set('')"
              (keydown.enter)="saveOnEnter($event)"
            />
            <button
              adaptHlmButton
              type="button"
              data-adapttable-part="views-save"
              data-spartan-part="views-save"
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

  protected readonly panelStyle = computed(() => {
    this.popover.open();
    return {
      ...MENU_PANEL_STYLE,
      "inline-size": "min(320px, calc(100vw - 16px))",
      "box-sizing": "border-box",
      // The native overlay host owns gutter correction in either direction.
      translate: "0px",
    };
  });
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
  protected readonly popover = menuPopover();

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
