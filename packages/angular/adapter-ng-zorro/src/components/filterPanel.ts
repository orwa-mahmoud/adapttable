/**
 * The filters form both overlays hold, and the slide-in filters drawer.
 */
import {
  AdaptFilterTreeChrome,
  type FilterOverlaySlotProps,
  type FiltersFormSlotProps,
  restoreFocusSoon,
  watchClickedOpener,
  whenTakenAway,
} from "@adapttable/angular/adapter";
import { DOCUMENT, NgTemplateOutlet } from "@angular/common";
import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  type TemplateRef,
  viewChild,
} from "@angular/core";
import { NzButtonModule } from "ng-zorro-antd/button";
import { NzCardModule } from "ng-zorro-antd/card";
import { NzDrawerComponent, NzDrawerModule } from "ng-zorro-antd/drawer";

import { AdaptWidgetFilterForm } from "./autoFilterForm";
import { TREE_SLOTS } from "./filterTreeBuilder";
import { OVERLAY_Z, overlayEscapeHandled } from "./overlayPlacement";

/** An overlay's props in Angular: its content is a template. */

/**
 * The filters form both overlays hold: the nested AND/OR builder, then the
 * simple fields.
 *
 * @internal
 */
@Component({
  selector: "adapt-filters-form",
  imports: [AdaptWidgetFilterForm, AdaptFilterTreeChrome],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let p = props();
    <div
      data-adapttable-part="filters-form"
      style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 20px 16px"
    >
      <div style="grid-column: 1 / -1">
        <adapt-filter-tree-chrome
          [defs]="p.defs"
          [source]="p.source"
          [labels]="p.labels"
          [registry]="p.registry"
          [defaultExpanded]="p.defaultExpanded ?? false"
          [slots]="treeSlots"
        />
      </div>
      @if (p.showSimpleFields) {
        <adapt-widget-filter-form
          [defs]="p.defs"
          [source]="p.source"
          [labels]="p.labels"
          [registry]="p.registry"
        />
      }
    </div>
  `,
})
export class AdaptFiltersForm {
  /** The slot's props. */
  readonly props = input.required<FiltersFormSlotProps<unknown>>();

  protected readonly treeSlots = TREE_SLOTS;
}

/** The kit owns the backdrop, focus trap and focus restoration. @internal */
@Component({
  selector: "adapt-filter-drawer",
  imports: [NgTemplateOutlet, NzButtonModule, NzCardModule, NzDrawerModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let p = props();
    <span [dir]="p.dir ?? 'ltr'">
      @if (p.open) {
        <nz-drawer
          #drawer
          [nzVisible]="true"
          [nzMask]="true"
          [nzMaskClosable]="true"
          [nzClosable]="false"
          [nzKeyboard]="false"
          [nzWidth]="420"
          [nzPlacement]="p.dir === 'rtl' ? 'left' : 'right'"
          [nzZIndex]="zIndex"
          [nzTitle]="header"
          [nzFooter]="footer"
          (nzOnClose)="p.onClose()"
        >
          <ng-container *nzDrawerContent>
            <div [dir]="p.dir ?? 'ltr'">
              <ng-container [ngTemplateOutlet]="p.filters" />
            </div>
          </ng-container>
        </nz-drawer>
      }
    </span>
    <ng-template #header>
      <header
        [dir]="p.dir ?? 'ltr'"
        style="display: flex; align-items: center; justify-content: space-between; gap: 12px"
      >
        <h3 style="margin: 0; font-size: 16px; font-weight: 600">
          {{ p.labels.filters
          }}{{
            p.activeFilterCount > 0 ? " (" + p.activeFilterCount + ")" : ""
          }}
        </h3>
        <button
          nz-button
          type="button"
          [attr.aria-label]="p.labels.cancel"
          (click)="p.onClose()"
        >
          <span>× </span>
        </button>
      </header>
    </ng-template>
    <ng-template #footer>
      <footer
        [dir]="p.dir ?? 'ltr'"
        style="display: flex; align-items: center; justify-content: space-between; gap: 12px"
      >
        <button
          data-adapttable-part="filters-clear"
          nz-button
          type="button"
          [disabled]="p.activeFilterCount === 0"
          (click)="p.onClearFilters()"
        >
          <span>{{ p.labels.clearAll }} </span>
        </button>
        <button
          data-adapttable-part="filters-done"
          nz-button
          nzType="primary"
          type="button"
          (click)="p.onClose()"
        >
          <span>{{ p.labels.filtersDone }} </span>
        </button>
      </footer>
    </ng-template>
  `,
})
export class AdaptFilterDrawer {
  readonly props =
    input.required<FilterOverlaySlotProps<TemplateRef<unknown>>>();
  protected readonly zIndex = OVERLAY_Z;
  private readonly drawer = viewChild(NzDrawerComponent);
  private opener: HTMLElement | null = null;
  private readonly openers = watchClickedOpener(inject(DOCUMENT));

  constructor() {
    inject(DestroyRef).onDestroy(() => this.openers.stop());
    const { nativeElement: host } = inject<ElementRef<Element>>(ElementRef);
    afterRenderEffect((onCleanup) => {
      const { open, onClose } = this.props();
      if (open) onCleanup(whenTakenAway(host, onClose));
    });
    // NG-ZORRO restores focus on close(), but template destruction only
    // disposes its overlay. Each open uses a fresh native trap; release it
    // and restore its own captured opener when Angular removes the view.
    afterRenderEffect((onCleanup) => {
      const drawer = this.drawer();
      if (!drawer) return;
      onCleanup(() => {
        drawer.focusTrap?.destroy();
        const opener = this.opener ?? drawer.previouslyFocusedElement ?? null;
        this.opener = null;
        if (opener?.isConnected) opener.focus();
        restoreFocusSoon(opener);
      });
    });
    afterRenderEffect(() => {
      const p = this.props();
      const overlay = this.drawer()?.overlayRef?.overlayElement;
      if (!p.open || !overlay) return;
      const panel = overlay.querySelector<HTMLElement>(".ant-drawer-content");
      this.opener ??= this.openers.current(panel);
      if (panel) {
        panel.dataset.state = "open";
        panel.setAttribute("role", "dialog");
        panel.setAttribute("aria-modal", "true");
        panel.setAttribute("aria-label", p.labels.filters);
        panel.setAttribute("tabindex", "-1");
        panel.dataset.dir = p.dir ?? "ltr";
        panel.dir = p.dir ?? "ltr";
        if (!panel.contains(document.activeElement)) panel.focus();
      }
      const mask = overlay.querySelector<HTMLElement>(".ant-drawer-mask");
      if (mask) {
        mask.dataset.state = "open";
      }
    });
    effect((onCleanup) => {
      if (!this.props().open) return;
      const onKey = (event: KeyboardEvent): void => {
        if (event.key === "Escape" && !overlayEscapeHandled(event))
          this.props().onClose();
      };
      document.addEventListener("keydown", onKey);
      onCleanup(() => document.removeEventListener("keydown", onKey));
    });
  }
}
