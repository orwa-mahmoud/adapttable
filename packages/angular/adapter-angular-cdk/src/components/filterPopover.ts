/** CDK connected filter card, intentionally without a backdrop. */
import {
  AdaptPanelFocus,
  eventOrigin,
  type FilterOverlaySlotProps,
  injectPopoverSpace,
  isComposingKey,
} from "@adapttable/angular/adapter";
import { A11yModule } from "@angular/cdk/a11y";
import { BidiModule } from "@angular/cdk/bidi";
import { type ConnectedPosition, OverlayModule } from "@angular/cdk/overlay";
import { NgTemplateOutlet } from "@angular/common";
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  type ElementRef,
  input,
  type TemplateRef,
  viewChild,
} from "@angular/core";

/** @internal */
@Component({
  selector: "adapt-filter-popover",
  imports: [
    AdaptPanelFocus,
    A11yModule,
    BidiModule,
    OverlayModule,
    NgTemplateOutlet,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let p = props();
    <span
      #anchor
      data-adapttable-part="filters-anchor"
      [dir]="p.dir ?? 'ltr'"
      cdkOverlayOrigin
      #origin="cdkOverlayOrigin"
      style="display: inline-flex"
    >
      @if (p.children; as trigger) {
        <ng-container [ngTemplateOutlet]="trigger" />
      }
      <ng-template
        cdkConnectedOverlay
        [cdkConnectedOverlayOrigin]="origin"
        [cdkConnectedOverlayOpen]="p.open"
        [cdkConnectedOverlayHasBackdrop]="false"
        [cdkConnectedOverlayDisableClose]="true"
        [cdkConnectedOverlayPositions]="positions"
        [cdkConnectedOverlayViewportMargin]="8"
        [cdkConnectedOverlayPush]="false"
        [cdkConnectedOverlayFlexibleDimensions]="true"
        [cdkConnectedOverlayWidth]="340"
        cdkConnectedOverlayPanelClass="adapt-cdk-overlay"
        (overlayOutsideClick)="outside($event)"
        (overlayKeydown)="keydown($event)"
        (detach)="p.open ? p.onClose() : undefined"
      >
        <section
          #card
          adaptPanelFocus
          [style.max-height.px]="availableHeight()"
          style="display: flex; flex-direction: column; overflow: hidden; width: 100%; max-width: calc(100vw - 16px)"
          data-adapttable-part="filters-popover"
          class="adapt-cdk-surface adapt-cdk-filter-card"
          [dir]="p.dir ?? 'ltr'"
          [attr.data-dir]="p.dir ?? 'ltr'"
          role="dialog"
          [attr.aria-label]="p.labels.filters"
        >
          <header
            data-adapttable-part="filters-header"
            class="adapt-cdk-surface-header"
          >
            <h3 data-adapttable-part="filters-title">
              {{ p.labels.filters
              }}{{
                p.activeFilterCount > 0 ? " (" + p.activeFilterCount + ")" : ""
              }}
            </h3>
            <button
              cdkMonitorElementFocus
              data-adapttable-cdk-control
              type="button"
              data-adapttable-part="filters-clear"
              [disabled]="p.activeFilterCount === 0"
              (click)="p.onClearFilters()"
            >
              {{ p.labels.clearAll }}
            </button>
          </header>
          <div
            data-adapttable-part="filters-body"
            style="min-height: 0; overflow-y: auto; overscroll-behavior: contain; padding-block-end: 4px; scroll-padding-block: 4px"
          >
            <ng-container [ngTemplateOutlet]="p.filters" />
          </div>
          <footer
            style="flex: none; display: flex; justify-content: flex-end; padding-block-start: 12px"
          >
            <button
              data-adapttable-part="filters-done"
              cdkMonitorElementFocus
              data-adapttable-cdk-control
              type="button"
              (click)="done()"
            >
              {{ p.labels.filtersDone }}
            </button>
          </footer>
        </section>
      </ng-template>
    </span>
  `,
})
export class AdaptFilterPopover {
  readonly props =
    input.required<FilterOverlaySlotProps<TemplateRef<unknown>>>();
  private readonly anchor =
    viewChild.required<ElementRef<HTMLElement>>("anchor");
  private readonly viewportSpace = injectPopoverSpace({
    origin: () => this.anchor()?.nativeElement,
    open: () => this.props().open,
    reserve: 16,
    allowAbove: () => {
      const origin = this.anchor()?.nativeElement;
      const viewport = origin?.ownerDocument.defaultView;
      return (
        viewport != null &&
        viewport.innerHeight - origin.getBoundingClientRect().bottom - 16 < 160
      );
    },
  });
  protected readonly availableHeight = computed(() =>
    Math.min(560, this.viewportSpace())
  );
  private readonly belowPositions: ConnectedPosition[] = [
    {
      originX: "end",
      originY: "bottom",
      overlayX: "end",
      overlayY: "top",
      offsetY: 4,
      panelClass: "adapt-cdk-filter-overlay",
    },
    // Search can be absent, placing the trigger at the other toolbar edge.
    // Keep both logical alignments below the trigger, including in RTL.
    {
      originX: "start",
      originY: "bottom",
      overlayX: "start",
      overlayY: "top",
      offsetY: 4,
      panelClass: "adapt-cdk-filter-overlay",
    },
    {
      originX: "center",
      originY: "bottom",
      overlayX: "center",
      overlayY: "top",
      offsetY: 4,
      panelClass: "adapt-cdk-filter-overlay",
    },
  ];
  protected readonly positions: ConnectedPosition[] = [
    ...this.belowPositions,
    ...this.belowPositions.map<ConnectedPosition>((position) => ({
      ...position,
      originY: "top",
      overlayY: "bottom",
      offsetY: -4,
    })),
  ];
  private readonly card = viewChild<ElementRef<HTMLElement>>("card");

  protected outside(event: MouseEvent): void {
    const target = eventOrigin(event);
    const card = this.card()?.nativeElement;
    if (
      !(target instanceof Node) ||
      this.anchor().nativeElement.contains(target)
    )
      return;
    // CDK observes outside clicks during capture. Let the target's handler
    // finish before deciding whether a removed target or focused field closes.
    queueMicrotask(() => {
      if (
        !target.isConnected ||
        !card ||
        this.card()?.nativeElement !== card ||
        card.contains(target) ||
        card.contains(document.activeElement)
      )
        return;
      if (this.props().open) this.props().onClose();
    });
  }

  protected keydown(event: KeyboardEvent): void {
    if (
      event.key !== "Escape" ||
      event.defaultPrevented ||
      isComposingKey(event)
    )
      return;
    event.preventDefault();
    event.stopPropagation();
    this.props().onClose();
    this.anchor()
      .nativeElement.querySelector<HTMLElement>('button, [role="button"]')
      ?.focus();
  }

  /** Done goes away with the card, so the focus goes back to the button. */
  protected done(): void {
    this.props().onClose();
    this.anchor()
      .nativeElement.querySelector<HTMLElement>('button, [role="button"]')
      ?.focus();
  }
}
