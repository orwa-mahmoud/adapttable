/**
 * The Columns menu: a disclosure button and a panel where each column has a
 * reorder grip, an eye toggle, a pin toggle and a submenu of actions — drawn
 * with Brain/Helm controls, over the menu model in `@adapttable/angular`.
 */
import {
  AdaptAttrs,
  AdaptColumnMenuEdgeRowModel,
  AdaptColumnMenuModel,
  AdaptColumnMenuRowModel,
  AdaptComposingKeys,
  AdaptIcon,
  AdaptLiveRegion,
  isComposingKey,
} from "@adapttable/angular/adapter";
import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  type ElementRef,
  viewChild,
} from "@angular/core";
import {
  BrnCollapsible,
  BrnCollapsibleContent,
  BrnCollapsibleTrigger,
} from "@spartan-ng/brain/collapsible";
import {
  BrnPopoverContent,
  BrnPopoverTrigger,
} from "@spartan-ng/brain/popover";

import {
  HlmButton,
  HlmInput,
  HlmNativeOption,
  HlmNativeSelect,
  HlmSeparator,
} from "../helm/controls";
import { HlmPopover, HlmPopoverLabel } from "../helm/popover";
import { provideTablePanels } from "../helm/tableOverlays";
import { MENU_PANEL_STYLE, menuPopover } from "./menuPopover";

/** The menu's props, with the row type erased as every slot erases it. */

/** Whether a submenu item is a choice rather than a plain action. */

/**
 * One column's row: grip, eye, name, pin, and the "more" submenu with the
 * rename editor.
 *
 * @internal
 */
@Component({
  selector: "adapt-column-menu-row",
  imports: [
    BrnCollapsible,
    BrnCollapsibleContent,
    BrnCollapsibleTrigger,
    HlmButton,
    HlmInput,
    HlmNativeSelect,
    HlmNativeOption,
    AdaptAttrs,
    AdaptIcon,
    AdaptLiveRegion,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  template: `
    @let r = row();
    @let p = props();
    <div
      brnCollapsible
      [expanded]="open()"
      (expandedChange)="open.set($event)"
      data-adapttable-part="column-menu-item"
      [attr.data-hidden]="r.hidden ? '' : null"
      [attr.data-pinned]="r.pinned ?? null"
      [style.cursor]="r.canMove ? 'grab' : 'default'"
      [adaptAttrs]="
        r.canMove ? drag().rowAttrs(r.key, r.index, p.layout.move) : {}
      "
    >
      <button
        adaptHlmButton
        type="button"
        data-adapttable-part="column-menu-grip"
        data-spartan-part="column-menu-grip"
        [attr.aria-disabled]="r.canMove ? null : 'true'"
        [adaptAttrs]="
          r.canMove
            ? drag().gripAttrs(
                r.key,
                r.index,
                p.layout.move,
                p.labels.moveStart + ' / ' + p.labels.moveEnd + ': ' + r.name
              )
            : {}
        "
      >
        <svg [adaptIcon]="gripIcon"></svg>
      </button>
      <button
        adaptHlmButton
        type="button"
        data-adapttable-part="column-menu-visibility"
        data-spartan-part="column-menu-visibility"
        [attr.data-active]="r.hidden ? null : ''"
        [attr.aria-label]="
          (r.hidden ? p.labels.showColumn : p.labels.hideColumn) + ': ' + r.name
        "
        [disabled]="!r.canHide"
        (click)="p.layout.toggleVisible(r.key)"
      >
        <svg [adaptIcon]="r.hidden ? eyeOff : eyeOn"></svg>
      </button>
      <span
        data-adapttable-part="column-menu-label"
        data-spartan-part="column-menu-label"
        [attr.data-hidden]="r.hidden ? '' : null"
        >{{ r.name }}</span
      >
      <button
        adaptHlmButton
        type="button"
        data-adapttable-part="column-menu-pin"
        data-spartan-part="column-menu-pin"
        [attr.data-active]="r.pinned !== undefined ? '' : null"
        [attr.aria-label]="pinLabel(r, p) + ': ' + r.name"
        [disabled]="!r.canPin"
        (click)="p.layout.setPinned(r.key, nextPin(r))"
      >
        <svg [adaptIcon]="pinIcon"></svg>
      </button>
      <button
        adaptHlmButton
        type="button"
        brnCollapsibleTrigger
        data-adapttable-part="column-menu-more"
        [attr.aria-expanded]="open()"
        [attr.aria-label]="p.labels.columnActions + ': ' + r.name"
      >
        ⋯
      </button>
      @if (open()) {
        <div brnCollapsibleContent data-adapttable-part="column-menu-submenu">
          @for (item of actions(); track item.id) {
            @if (asChoice(item); as choice) {
              <label data-adapttable-part="column-menu-choice">
                <span data-spartan-part="column-menu-choice-label">{{
                  choice.label
                }}</span>
                <select
                  adaptHlmNativeSelect
                  data-spartan-part="column-menu-choice-select"
                  [attr.aria-label]="choice.label"
                  [value]="choice.value"
                  [disabled]="choice.disabled"
                  (change)="choice.onChange($any($event.target).value)"
                >
                  @for (option of choice.options; track option.value) {
                    <option
                      adaptHlmNativeOption
                      [value]="option.value"
                      [selected]="option.value === choice.value"
                    >
                      {{ option.label }}
                    </option>
                  }
                </select>
              </label>
            } @else {
              <button
                adaptHlmButton
                type="button"
                data-adapttable-part="column-menu-action"
                [disabled]="
                  asAction(item).disabled ||
                  (item.id === 'rename' && rename.editing())
                "
                (click)="runAction(item)"
              >
                {{ item.label }}
              </button>
            }
          }
          @if (rename.editing()) {
            <form
              data-adapttable-part="column-rename-form"
              (submit)="$event.preventDefault(); rename.submit()"
            >
              <label
                data-adapttable-part="column-rename-label"
                [attr.for]="rename.inputId"
                >{{ p.labels.columnName }}</label
              >
              <input
                adaptHlmInput
                data-adapttable-part="column-rename-input"
                [adaptAttrs]="rename.inputAttrs()"
              />
              @if (rename.error(); as error) {
                <span
                  data-adapttable-part="column-rename-error"
                  role="alert"
                  [attr.id]="rename.errorId"
                  >{{ error }}</span
                >
              }
              <button
                adaptHlmButton
                type="submit"
                data-adapttable-part="column-rename-save"
              >
                {{ p.labels.saveColumnName }}
              </button>
              <button
                adaptHlmButton
                type="button"
                data-adapttable-part="column-rename-cancel"
                (click)="rename.cancel()"
              >
                {{ p.labels.cancelColumnRename }}
              </button>
            </form>
          }
        </div>
      }
      <div
        [adaptLiveRegion]="rename.announcement()"
        part="column-rename-announcer"
      ></div>
    </div>
  `,
})
export class AdaptColumnMenuRow extends AdaptColumnMenuRowModel {}

/**
 * A reserved column's row — row actions or the reorder grip — with its eye
 * and a one-click pin to the edge it always sits at.
 *
 * @internal
 */
@Component({
  selector: "adapt-column-menu-edge-row",
  imports: [HlmButton, AdaptIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  template: `
    @let hidden = layout().isHidden(columnKey());
    @let pinned = layout().state.pinned[columnKey()] !== undefined;
    <div
      data-adapttable-part="column-menu-item"
      [attr.data-actions]="side() === 'end' ? '' : null"
      [attr.data-reorder]="side() === 'start' ? '' : null"
      [attr.data-hidden]="hidden ? '' : null"
      [attr.data-pinned]="pinned ? side() : null"
    >
      <button
        adaptHlmButton
        type="button"
        data-adapttable-part="column-menu-visibility"
        data-spartan-part="column-menu-visibility"
        [attr.data-active]="hidden ? null : ''"
        [attr.aria-label]="(hidden ? showLabel() : hideLabel()) + ': ' + name()"
        (click)="layout().toggleVisible(columnKey())"
      >
        <svg [adaptIcon]="hidden ? eyeOff : eyeOn"></svg>
      </button>
      <span
        data-adapttable-part="column-menu-label"
        data-spartan-part="column-menu-label"
        [attr.data-hidden]="hidden ? '' : null"
        >{{ name() }}</span
      >
      <button
        adaptHlmButton
        type="button"
        data-adapttable-part="column-menu-pin"
        data-spartan-part="column-menu-pin"
        [attr.data-active]="pinned ? '' : null"
        [attr.aria-label]="(pinned ? unpinLabel() : pinLabel()) + ': ' + name()"
        (click)="layout().setPinned(columnKey(), pinned ? undefined : side())"
      >
        <svg [adaptIcon]="pinIcon"></svg>
      </button>
    </div>
  `,
})
export class AdaptColumnMenuEdgeRow extends AdaptColumnMenuEdgeRowModel {}

/**
 * The Columns menu in the toolbar.
 *
 * @public
 */
@Component({
  selector: "adapt-column-menu",
  imports: [
    AdaptComposingKeys,
    HlmPopover,
    HlmPopoverLabel,
    BrnPopoverContent,
    BrnPopoverTrigger,
    HlmButton,
    HlmInput,
    HlmSeparator,
    AdaptColumnMenuRow,
    AdaptColumnMenuEdgeRow,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [provideTablePanels()],
  template: `
    @let p = props();
    <div
      #root
      adaptHlmPopover
      [adaptHlmPopoverLabel]="p.labels.columns"
      [state]="popover.open() ? 'open' : 'closed'"
      (closed)="restoreTrigger()"
      (stateChanged)="popover.setOpen($event === 'open')"
      data-spartan-part="column-menu"
      style="position: relative"
    >
      <button
        adaptHlmButton
        #trigger
        (pointerdown)="trigger.focus()"
        brnPopoverTrigger
        type="button"
        data-adapttable-part="column-menu-button"
        aria-haspopup="dialog"
        style="flex-shrink: 0; white-space: nowrap"
        [attr.aria-expanded]="popover.open()"
        [attr.data-active]="popover.open() ? '' : null"
      >
        {{ p.labels.columns }}
      </button>
      <ng-template brnPopoverContent>
        <fieldset
          adaptComposingKeys
          #panel
          class="at-spartan-surface at-spartan-popover"
          data-adapttable-kit="spartan"
          data-adapttable-part="column-menu-panel"
          data-spartan-part="column-menu-panel"
          [attr.aria-label]="p.labels.columns"
          [attr.dir]="p.dir ?? null"
          [style]="panelStyle"
        >
          <div data-spartan-part="column-menu-header">
            <span
              data-adapttable-part="column-menu-title"
              data-spartan-part="column-menu-title"
              >{{ p.labels.columns }}</span
            >
          </div>
          <input
            adaptHlmInput
            type="search"
            data-adapttable-part="column-menu-search"
            [attr.placeholder]="p.labels.searchColumns"
            [attr.aria-label]="p.labels.searchColumns"
            [value]="query()"
            (input)="query.set($any($event.target).value)"
          />
          <div data-adapttable-part="column-menu-bulk">
            <button
              adaptHlmButton
              type="button"
              data-adapttable-part="column-menu-bulk-button"
              (click)="showAll()"
            >
              {{ p.labels.showAllColumns }}
            </button>
            <button
              adaptHlmButton
              type="button"
              data-adapttable-part="column-menu-bulk-button"
              (click)="hideAll()"
            >
              {{ p.labels.hideAllColumns }}
            </button>
            <button
              adaptHlmButton
              type="button"
              data-adapttable-part="column-menu-bulk-button"
              (click)="unpinAll()"
            >
              {{ p.labels.unpinAllColumns }}
            </button>
          </div>
          @for (row of rows(); track row.key) {
            <adapt-column-menu-row [row]="row" [props]="p" [drag]="drag" />
          }
          @if (p.hasRowReorder || p.hasRowActions) {
            <div
              adaptHlmSeparator
              data-adapttable-part="column-menu-separator"
              data-spartan-part="column-menu-separator"
            ></div>
          }
          @if (p.hasRowReorder) {
            <adapt-column-menu-edge-row
              [layout]="p.layout"
              [columnKey]="reorderKey"
              side="start"
              [name]="p.labels.reorderRow"
              [showLabel]="p.labels.showColumn"
              [hideLabel]="p.labels.hideColumn"
              [pinLabel]="p.labels.pinStart"
              [unpinLabel]="p.labels.unpin"
            />
          }
          @if (p.hasRowActions) {
            <adapt-column-menu-edge-row
              [layout]="p.layout"
              [columnKey]="actionsKey"
              side="end"
              [name]="p.labels.actions"
              [showLabel]="p.labels.showColumn"
              [hideLabel]="p.labels.hideColumn"
              [pinLabel]="p.labels.pinEnd"
              [unpinLabel]="p.labels.unpin"
            />
          }
          <button
            adaptHlmButton
            type="button"
            data-adapttable-part="column-menu-auto-size"
            data-spartan-part="column-menu-auto-size"
            (click)="p.onAutoSize()"
          >
            {{ p.labels.autoSizeColumns }}
          </button>
          <button
            adaptHlmButton
            type="button"
            data-adapttable-part="column-menu-reset"
            data-spartan-part="column-menu-reset"
            (click)="p.layout.reset()"
          >
            {{ p.labels.resetColumns }}
          </button>
        </fieldset>
      </ng-template>
    </div>
  `,
})
export class AdaptColumnMenu extends AdaptColumnMenuModel {
  private readonly opener =
    viewChild.required<ElementRef<HTMLElement>>("trigger");
  private escapePending = false;
  constructor() {
    super();
    afterRenderEffect((cleanup) => {
      if (!this.popover.open()) return;
      const document = this.opener().nativeElement.ownerDocument;
      const keydown = (event: KeyboardEvent) => {
        if (
          event.key !== "Escape" ||
          isComposingKey(event) ||
          (event.target instanceof Element &&
            event.target.closest(
              '[data-adapttable-part="column-rename-input"]'
            ))
        )
          return;
        this.escapePending = true;
      };
      document.addEventListener("keydown", keydown, true);
      cleanup(() => document.removeEventListener("keydown", keydown, true));
    });
  }
  protected restoreTrigger(): void {
    if (this.escapePending) this.opener().nativeElement.focus();
    this.escapePending = false;
  }
  protected readonly panelStyle = MENU_PANEL_STYLE;

  protected readonly popover = menuPopover();
}
