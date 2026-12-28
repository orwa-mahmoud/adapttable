/**
 * The funnel on a column's header: opens that column's filter field under
 * the header, and closes on an outside press or once a single-control write
 * finishes, when the table asks for that.
 */
import {
  AdaptComposingKeys,
  AdaptIcon,
  type FilterHeaderControlProps,
  injectHeaderFilterTrigger,
} from "@adapttable/angular/adapter";
import {
  AdaptAutoFilterForm,
  ɵHlmButton as HlmButton,
  ɵHlmPopoverLabel as HlmPopoverLabel,
  ɵprovideTablePanels as provideTablePanels,
} from "@adapttable/spartan";
import {
  afterEveryRender,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  input,
  signal,
} from "@angular/core";
import {
  BrnPopover,
  BrnPopoverContent,
  BrnPopoverTrigger,
} from "@spartan-ng/brain/popover";

/**
 * The funnel on a column's header: opens that column's filter field under
 * the header, and closes on an outside press or once a single-control write
 * finishes, when the table asks for that.
 *
 * @internal
 */
@Component({
  providers: [provideTablePanels()],
  selector: "adapt-header-filter-trigger",
  imports: [
    AdaptComposingKeys,
    AdaptAutoFilterForm,
    AdaptIcon,
    HlmButton,
    BrnPopover,
    HlmPopoverLabel,
    BrnPopoverContent,
    BrnPopoverTrigger,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let p = props();
    <div
      brnPopover
      [align]="direction() === 'rtl' ? 'end' : 'start'"
      [sideOffset]="4"
      [adaptHlmPopoverLabel]="filter.caption()"
      data-adapttable-part="filter-header-trigger"
      style="position: relative; display: inline-block"
      [attr.data-adapttable-header-filter]="filter.overlay.sessionId"
      [state]="filter.overlay.open() ? 'open' : 'closed'"
      (stateChanged)="filter.overlay.setOpen($event === 'open')"
    >
      <button
        adaptHlmButton
        brnPopoverTrigger
        style="list-style: none; cursor: pointer; display: inline-flex; align-items: center; padding: 2px"
        [attr.aria-label]="filter.caption()"
        [attr.data-active]="filter.active() ? '' : null"
      >
        <svg [adaptIcon]="filter.icon"></svg>
      </button>
      <ng-template brnPopoverContent>
        <div
          class="at-spartan-surface at-spartan-popover"
          data-adapttable-kit="spartan"
          adaptComposingKeys
          data-adapttable-part="filter-header-cell"
          [attr.dir]="direction()"
        >
          <adapt-auto-filter-form
            [defs]="[p.def]"
            [source]="filter.source()"
            [labels]="p.labels"
            [registry]="filter.registry()"
          />
        </div>
      </ng-template>
    </div>
  `,
})
export class AdaptHeaderFilterTrigger {
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly directionValue = signal<"ltr" | "rtl">("ltr");
  protected readonly direction = this.directionValue.asReadonly();

  constructor() {
    // Native dir inheritance is DOM state, not a computed signal dependency.
    // Observe inherited DOM changes after an Angular render, not through a
    // global mutation observer. This read-phase render callback is
    // browser-only and is retired with the component's injection context.
    afterEveryRender({
      read: () => {
        const next =
          this.element.nativeElement.closest<HTMLElement>("[dir]")?.dir ===
          "rtl"
            ? "rtl"
            : "ltr";
        if (next !== this.directionValue()) this.directionValue.set(next);
      },
    });
  }
  /** The slot's props. */
  readonly props = input.required<FilterHeaderControlProps<unknown>>();

  /** The funnel's state, and its panel's. */
  protected readonly filter = injectHeaderFilterTrigger(this.props, {
    // Brain recognises its portaled checklist and owns outside dismissal.
    pointerDismiss: false,
  });
}
