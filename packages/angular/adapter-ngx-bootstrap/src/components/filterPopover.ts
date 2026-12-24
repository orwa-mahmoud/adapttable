/** ngx-bootstrap's anchored, backdrop-free filter overlay. */
import {
  AdaptComposingKeys,
  AdaptPanelFocus,
  type FilterOverlaySlotProps,
  injectPopoverSpace,
  isComposingKey,
} from "@adapttable/angular/adapter";
import { NgTemplateOutlet } from "@angular/common";
import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  type ElementRef,
  input,
  type TemplateRef,
  viewChild,
} from "@angular/core";
import { PopoverDirective } from "ngx-bootstrap/popover";

import { injectBootstrapOverlayContainer } from "./bootstrapOverlay";
import { fitBootstrapPopoverHorizontally } from "./bootstrapPopoverGeometry";
import { keepRemovedContentInside } from "./removedContent";

/**
 * The kit owns placement, outside-click dismissal and Escape handling. The
 * card opens below its trigger and flips above it when the room runs out. It
 * names no side variation, because ngx-bootstrap's flip keeps a variation
 * onto side placements it cannot draw; the card lines up with the trigger's
 * end edge and fits the viewport itself.
 */
@Component({
  selector: "adapt-filter-popover",
  imports: [
    AdaptComposingKeys,
    AdaptPanelFocus,
    NgTemplateOutlet,
    PopoverDirective,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let p = props();
    <span
      #anchor
      data-ngx-bootstrap-part="filters-anchor"
      [popover]="content"
      [container]="overlayContainer()"
      triggers="manual"
      [outsideClick]="true"
      [adaptivePosition]="true"
      boundariesElement="viewport"
      placement="bottom"
      containerClass="adapttable-filter-popover"
      (onHidden)="closed()"
      (onShown)="shown()"
      style="position: relative; display: inline-flex"
    >
      @if (p.children; as trigger) {
        <ng-container [ngTemplateOutlet]="trigger" />
      }
    </span>
    <ng-template #content>
      <div
        #card
        adaptComposingKeys
        adaptPanelFocus
        data-ngx-bootstrap-part="filters-popover"
        [style.max-height.px]="availableHeight()"
        style="display: flex; flex-direction: column; overflow: hidden; width: 340px; max-width: 100%"
        (click)="keepRemovedContentInside($event)"
        [attr.dir]="p.dir ?? 'ltr'"
        [attr.data-dir]="p.dir ?? 'ltr'"
        role="dialog"
        [attr.aria-label]="p.labels.filters"
      >
        <header data-ngx-bootstrap-part="filters-header">
          <h3 data-ngx-bootstrap-part="filters-title">
            {{ p.labels.filters
            }}{{
              p.activeFilterCount > 0 ? " (" + p.activeFilterCount + ")" : ""
            }}
          </h3>
          <button
            data-adapttable-part="filters-clear"
            class="btn btn-outline-secondary btn-sm"
            type="button"
            data-ngx-bootstrap-part="filters-clear"
            [disabled]="p.activeFilterCount === 0"
            (click)="p.onClearFilters()"
          >
            {{ p.labels.clearAll }}
          </button>
        </header>
        <div
          data-ngx-bootstrap-part="filters-body"
          style="min-height: 0; overflow-y: auto; overscroll-behavior: contain; padding-block-end: 4px; scroll-padding-block: 4px"
        >
          <ng-container [ngTemplateOutlet]="p.filters" />
        </div>
        <footer
          style="flex: none; display: flex; justify-content: flex-end; padding-block-start: 12px"
        >
          <button
            data-adapttable-part="filters-done"
            class="btn btn-primary btn-sm"
            type="button"
            (click)="p.onClose()"
          >
            {{ p.labels.filtersDone }}
          </button>
        </footer>
      </div>
    </ng-template>
  `,
})
export class AdaptFilterPopover {
  /** The binding's overlay contract. */
  readonly props =
    input.required<FilterOverlaySlotProps<TemplateRef<unknown>>>();
  protected readonly overlayContainer = injectBootstrapOverlayContainer();
  private readonly popover = viewChild.required(PopoverDirective);
  private readonly anchor =
    viewChild.required<ElementRef<HTMLElement>>("anchor");
  private readonly card = viewChild<ElementRef<HTMLElement>>("card");
  private readonly viewportSpace = injectPopoverSpace({
    origin: () => this.anchor()?.nativeElement,
    open: () => this.props().open,
    reserve: 48,
    allowAbove: () => {
      const origin = this.anchor()?.nativeElement;
      const viewport = origin?.ownerDocument.defaultView;
      return (
        viewport != null &&
        viewport.innerHeight - origin.getBoundingClientRect().bottom - 48 < 160
      );
    },
  });
  protected readonly availableHeight = computed(() =>
    Math.min(560, this.viewportSpace())
  );
  private restoreFocus = false;

  constructor() {
    afterRenderEffect((cleanup) => {
      const pane =
        this.card()?.nativeElement.closest<HTMLElement>("popover-container");
      if (!this.props().open || !pane) return;
      this.availableHeight();
      const viewport = pane.ownerDocument.defaultView;
      const fit = () =>
        fitBootstrapPopoverHorizontally(pane, {
          anchor: this.anchor().nativeElement,
          dir: this.props().dir,
        });
      fit();
      const resize =
        typeof ResizeObserver === "undefined" ? null : new ResizeObserver(fit);
      resize?.observe(pane);
      // ngx-bootstrap can write a new native transform without resizing.
      let nativeTransform = pane.style.transform;
      const placement = new MutationObserver(() => {
        if (pane.style.transform === nativeTransform) return;
        nativeTransform = pane.style.transform;
        fit();
      });
      placement.observe(pane, { attributes: true, attributeFilter: ["style"] });
      viewport?.addEventListener("resize", fit);
      viewport?.addEventListener("scroll", fit, true);
      cleanup(() => {
        resize?.disconnect();
        placement.disconnect();
        viewport?.removeEventListener("resize", fit);
        viewport?.removeEventListener("scroll", fit, true);
        pane.style.translate = "";
      });
    });
    afterRenderEffect((cleanup) => {
      const { open } = this.props();
      const overlay = this.popover();
      if (open && !overlay.isOpen()) overlay.show();
      if (!open && overlay.isOpen()) overlay.hide();
      if (!open) return;
      const document = this.anchor().nativeElement.ownerDocument;
      const keydown = (event: KeyboardEvent): void => {
        if (event.key === "Escape" && !isComposingKey(event)) {
          this.restoreFocus = true;
          overlay.hide();
        }
      };
      document.addEventListener("keydown", keydown, true);
      cleanup(() => document.removeEventListener("keydown", keydown, true));
    });
  }

  protected shown(): void {
    const anchor = this.anchor().nativeElement;
    // onShown precedes the directive's aria-describedby assignment. Its native
    // container is already mounted in this instance's dedicated portal.
    const selector = this.overlayContainer();
    const container = selector
      ? anchor.ownerDocument.querySelector(selector)
      : anchor.parentElement;
    const window = container?.querySelector("popover-container");
    // The card inside is the dialog; the library's own box only places it.
    window?.setAttribute("role", "presentation");
  }

  protected readonly keepRemovedContentInside: (event: MouseEvent) => void =
    keepRemovedContentInside;

  protected closed(): void {
    if (this.props().open) this.props().onClose();
    if (this.restoreFocus)
      this.anchor().nativeElement.querySelector("button")?.focus();
    this.restoreFocus = false;
  }
}
