/** A column's NG-ZORRO filter popover, preserving the binding's session. */
import {
  AdaptComposingKeys,
  AdaptIcon,
  AdaptPanelFocus,
  eventOrigin,
  type FilterHeaderControlProps,
  injectHeaderFilterTrigger,
} from "@adapttable/angular/adapter";
import {
  AdaptAutoFilterForm,
  OVERLAY_Z,
  overlayContains,
  overlayEscapeHandled,
  registerOverlayOrigin,
} from "@adapttable/ng-zorro";
import { DOCUMENT } from "@angular/common";
import {
  ChangeDetectionStrategy,
  Component,
  effect,
  ElementRef,
  inject,
  input,
  signal,
  viewChild,
} from "@angular/core";
import { NzButtonModule } from "ng-zorro-antd/button";
import { NzCardModule } from "ng-zorro-antd/card";
import { NzPopoverModule } from "ng-zorro-antd/popover";

/** The funnel and filter popover for one column. @internal */
@Component({
  selector: "adapt-header-filter-trigger",
  imports: [
    AdaptComposingKeys,
    AdaptPanelFocus,
    AdaptAutoFilterForm,
    AdaptIcon,
    NzButtonModule,
    NzCardModule,
    NzPopoverModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let p = props();
    <span
      #anchor
      data-adapttable-part="filter-header-trigger"
      [class]="p.className"
      [attr.data-adapttable-header-filter]="filter.overlay.sessionId"
      style="display: inline-flex"
    >
      <button
        #trigger
        nz-button
        nz-popover
        nzSize="small"
        nzType="text"
        type="button"
        [nzPopoverTrigger]="null"
        [nzPopoverBackdrop]="false"
        [nzPopoverVisible]="filter.overlay.open()"
        (nzPopoverVisibleChange)="onVisibleChange($event)"
        [nzPopoverContent]="content"
        [nzPopoverPlacement]="
          direction() === 'rtl' ? 'bottomRight' : 'bottomLeft'
        "
        [nzPopoverOverlayStyle]="overlayStyle"
        [attr.aria-label]="filter.caption()"
        [attr.aria-expanded]="filter.overlay.open()"
        aria-haspopup="dialog"
        [attr.data-active]="filter.active() ? '' : null"
        (click)="toggle($event)"
      >
        <svg [adaptIcon]="filter.icon"></svg>
      </button>
    </span>
    <ng-template #content>
      @if (filter.overlay.open()) {
        <div
          #panel
          role="dialog"
          [attr.aria-label]="filter.caption()"
          [dir]="direction()"
          [attr.data-adapttable-header-filter]="filter.overlay.sessionId"
          adaptComposingKeys
          data-adapttable-part="filter-header-cell"
          adaptPanelFocus
          style="min-width: 20rem; max-width: calc(100vw - 32px)"
        >
          <adapt-auto-filter-form
            [defs]="[p.def]"
            [source]="filter.source()"
            [labels]="p.labels"
            [registry]="filter.registry()"
          />
        </div>
      }
    </ng-template>
  `,
})
export class AdaptHeaderFilterTrigger {
  /** The slot's props. */
  readonly props = input.required<FilterHeaderControlProps<unknown>>();

  /** The funnel's state, and its panel's. */
  protected readonly filter = injectHeaderFilterTrigger(this.props, {
    pointerDismiss: false,
  });
  protected readonly overlayStyle = { zIndex: OVERLAY_Z };
  protected readonly direction = signal<"ltr" | "rtl">("ltr");
  private readonly document = inject(DOCUMENT);
  private readonly anchor =
    viewChild.required<ElementRef<HTMLElement>>("anchor");
  private readonly trigger = viewChild.required<
    ElementRef<HTMLButtonElement>,
    ElementRef<HTMLButtonElement>
  >("trigger", { read: ElementRef });
  private readonly panel = viewChild<ElementRef<HTMLElement>>("panel");

  constructor() {
    effect((onCleanup) => {
      if (!this.filter.overlay.open()) return;
      const anchor = this.anchor().nativeElement;
      const unregister = registerOverlayOrigin(
        anchor,
        () => this.panel()?.nativeElement
      );
      const outside = (event: Event): void => {
        if (overlayContains(anchor, eventOrigin(event))) return;
        this.filter.overlay.setOpen(false);
      };
      const escape = (event: KeyboardEvent): void => {
        if (event.key !== "Escape" || overlayEscapeHandled(event)) return;
        event.preventDefault();
        this.filter.overlay.setOpen(false);
        this.trigger().nativeElement.focus();
      };
      this.document.addEventListener("pointerdown", outside);
      this.document.addEventListener("keydown", escape);
      onCleanup(() => {
        unregister();
        this.document.removeEventListener("pointerdown", outside);
        this.document.removeEventListener("keydown", escape);
      });
    });
  }

  /**
   * Follow a dismissal the popover made itself: it hears Escape before the
   * document does, and leaves the open state and the focus to its host.
   */
  protected onVisibleChange(open: boolean): void {
    if (open || !this.filter.overlay.open()) return;
    this.filter.overlay.setOpen(false);
    this.trigger().nativeElement.focus();
  }

  protected toggle(event: MouseEvent): void {
    event.stopPropagation();
    const inherited =
      this.anchor().nativeElement.closest<HTMLElement>("[dir]")?.dir;
    this.direction.set(inherited === "rtl" ? "rtl" : "ltr");
    this.filter.overlay.setOpen(!this.filter.overlay.open());
  }
}
