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
import { PositioningService } from "ngx-bootstrap/positioning";

import { injectBootstrapOverlayContainer } from "./bootstrapOverlay";
import { followBootstrapPane } from "./bootstrapPopoverGeometry";
import { closeOnKeyboardClick } from "./keyboardClick";
import { keepRemovedContentInside } from "./removedContent";

/** The space a card keeps to the edge of the viewport, with its own frame. */
const RESERVE = 48;

/** Whether the room under the trigger is too short for a usable card. */
function shortBelow(anchor: HTMLElement | undefined): boolean {
  const viewport = anchor?.ownerDocument.defaultView;
  if (!anchor || !viewport) return false;
  const room = viewport.innerHeight - anchor.getBoundingClientRect().bottom;
  return room - RESERVE < 160;
}

/** Whether the card has more room above its trigger, and needs it. */
function opensAbove(anchor: HTMLElement): boolean {
  const { top, bottom } = anchor.getBoundingClientRect();
  const height = anchor.ownerDocument.defaultView?.innerHeight ?? 0;
  return shortBelow(anchor) && top > height - bottom;
}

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
            (click)="done()"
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
  /** The popover's own placement: the directive provides one for itself. */
  private readonly positioning = viewChild.required("anchor", {
    read: PositioningService,
  });
  private readonly anchor =
    viewChild.required<ElementRef<HTMLElement>>("anchor");
  private readonly card = viewChild<ElementRef<HTMLElement>>("card");
  private readonly viewportSpace = injectPopoverSpace({
    origin: () => this.anchor()?.nativeElement,
    open: () => this.props().open,
    reserve: RESERVE,
    allowAbove: () => shortBelow(this.anchor()?.nativeElement),
  });
  protected readonly availableHeight = computed(() =>
    Math.min(560, this.viewportSpace())
  );
  private restoreFocus = false;

  constructor() {
    closeOnKeyboardClick(
      () => this.props().open,
      () => [this.anchor().nativeElement, this.card()?.nativeElement],
      () => {
        this.props().onClose();
      }
    );
    afterRenderEffect((cleanup) => {
      const pane =
        this.card()?.nativeElement.closest<HTMLElement>("popover-container");
      if (!this.props().open || !pane) return;
      const anchor = this.anchor().nativeElement;
      // Left to itself the library goes to the side with the largest free
      // area, beside the trigger too. The card has the height of one side, so
      // it says which.
      this.availableHeight();
      this.positioning().position({
        element: pane,
        target: anchor,
        attachment: opensAbove(anchor) ? "top" : "bottom",
        appendToBody: false,
      });
      cleanup(followBootstrapPane(pane, { anchor, dir: this.props().dir }));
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

  /** Done goes away with the card, so the focus goes back to the button. */
  protected done(): void {
    this.restoreFocus = true;
    this.props().onClose();
  }
}
