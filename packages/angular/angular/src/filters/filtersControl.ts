/**
 * The toolbar's Filters button and the popover it opens, which `filters()`
 * brings.
 */
import {
  FILTER_POPOVER,
  FILTERS_FORM,
  FILTERS_ICON,
} from "@adapttable/core/binding";
import {
  Directive,
  effect,
  input,
  type TemplateRef,
  untracked,
  viewChild,
} from "@angular/core";

import type { TableView } from "../layout/dataTableShell";

/**
 * What a kit's Filters control reads. The kit draws the button in a
 * `#filtersTrigger` template and the form's slot in a `#filtersForm` one: the
 * popover anchors to the first, and the popover and the drawer hold the second.
 * Fill `FILTERS_CONTROL` with it from the kit's `filters()`.
 *
 * @public
 */
@Directive({})
export abstract class AdaptFiltersControlHost<TRow> {
  /** The table's view. */
  readonly props = input.required<{ readonly view: TableView<TRow> }>();
  /** The button's glyph. */
  protected readonly filtersIcon = FILTERS_ICON;
  /** The slots the control draws. */
  protected readonly filterSlots = {
    form: FILTERS_FORM,
    popover: FILTER_POPOVER,
  };
  private readonly form = viewChild<TemplateRef<unknown>>("filtersForm");
  private readonly trigger = viewChild<TemplateRef<unknown>>("filtersTrigger");

  constructor() {
    effect(() => {
      const { filters } = this.props().view;
      const parts = { form: this.form(), trigger: this.trigger() };
      untracked(() => filters?.drawnWith(parts));
    });
  }
}
