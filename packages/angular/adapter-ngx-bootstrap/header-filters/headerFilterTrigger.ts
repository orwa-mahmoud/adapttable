/**
 * The funnel on a column's header: opens that column's filter field under
 * the header, and closes on an outside press or once a single-control write
 * finishes, when the table asks for that.
 */
import {
  injectHeaderFilterOverlay,
  type TableSource,
} from "@adapttable/angular";
import {
  AdaptComposingKeys,
  AdaptIcon,
  AdaptPanelFocus,
  defaultFilterRegistry,
  type FilterHeaderControlProps,
  FILTERS_ICON,
  hasActiveHeaderFilter,
  headerFilterLabel,
} from "@adapttable/angular/adapter";
import {
  AdaptAutoFilterForm,
  ɵAdaptDialogToggle as AdaptDialogToggle,
  ɵinjectBootstrapOverlayContainer as injectBootstrapOverlayContainer,
} from "@adapttable/ngx-bootstrap";
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from "@angular/core";
import {
  BsDropdownDirective,
  BsDropdownMenuDirective,
} from "ngx-bootstrap/dropdown";

/**
 * The binding controls the header-filter session; ngx-bootstrap owns its overlay.
 * @internal
 */
@Component({
  selector: "adapt-header-filter-trigger",
  imports: [
    AdaptComposingKeys,
    AdaptDialogToggle,
    AdaptPanelFocus,
    AdaptAutoFilterForm,
    AdaptIcon,
    BsDropdownDirective,
    BsDropdownMenuDirective,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let p = props();
    <div
      #menu="bs-dropdown"
      dropdown
      [isAnimated]="false"
      [container]="overlayContainer()"
      [autoClose]="true"
      [insideClick]="true"
      data-adapttable-part="filter-header-trigger"
      style="position: relative; display: inline-block"
      [attr.data-adapttable-header-filter]="overlay.sessionId"
      [isOpen]="overlay.open()"
      (isOpenChange)="overlay.setOpen($event)"
    >
      <button
        #trigger
        type="button"
        class="btn btn-outline-secondary btn-sm"
        adaptDialogToggle
        style="list-style: none; cursor: pointer; display: inline-flex; align-items: center; padding: 2px"
        [attr.aria-label]="caption()"
        [attr.aria-expanded]="overlay.open()"
        [attr.data-active]="active() ? '' : null"
      >
        <svg [adaptIcon]="icon"></svg>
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
        @if (overlay.open()) {
          <div
            role="dialog"
            [attr.aria-label]="caption()"
            adaptComposingKeys
            data-adapttable-part="filter-header-cell"
            adaptPanelFocus
            style="inline-size: min(20rem, calc(100vw - 2rem)); padding: 0.5rem"
          >
            <adapt-auto-filter-form
              [defs]="[p.def]"
              [source]="formSource()"
              [labels]="p.labels"
              [registry]="p.registry ?? registry"
            />
          </div>
        }
      </div>
    </div>
  `,
})
export class AdaptHeaderFilterTrigger {
  protected readonly overlayContainer = injectBootstrapOverlayContainer();
  /** The slot's props. */
  readonly props = input.required<FilterHeaderControlProps<unknown>>();

  protected readonly icon = { ...FILTERS_ICON, width: 14, height: 14 };
  protected readonly registry = defaultFilterRegistry;
  protected readonly caption = computed(() => {
    const { def, labels } = this.props();
    return headerFilterLabel(def, labels);
  });
  protected readonly active = computed(() =>
    hasActiveHeaderFilter(this.props())
  );
  /** The overlay session for this column's funnel. */
  protected readonly overlay = injectHeaderFilterOverlay(
    {
      def: computed(() => this.props().def),
      source: computed(() => this.props().source),
      closeOnSelect: computed(() => this.props().closeOnSelect === true),
      registry: computed(() => this.props().registry ?? defaultFilterRegistry),
    },
    // ngx-bootstrap recognises its portaled menu and owns outside dismissal.
    { pointerDismiss: false }
  );
  /** The source the form writes, still a table source at runtime. */
  protected readonly formSource = computed(
    () => this.overlay.source() as TableSource<never>
  );
}
