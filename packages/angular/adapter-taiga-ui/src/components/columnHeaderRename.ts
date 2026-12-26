import {
  AdaptAttrs,
  AdaptLiveRegion,
  type ColumnHeaderRenameSlotProps,
  injectColumnRenameEditor,
} from "@adapttable/angular/adapter";
import { NgTemplateOutlet } from "@angular/common";
import { Component, computed, input, type TemplateRef } from "@angular/core";

import { TAIGA_CONTROLS } from "../taigaControls";

/**
 * Direct rename of a column from its header: a pencil, then the name field,
 * over the binding's rename editor.
 */

/**
 * The header's caption, replaced by the name field while a rename is open.
 *
 * The host's `onRename` is the layout's `setName`, which keeps the name and
 * tells the host.
 */
@Component({
  selector: "adapt-column-header-rename",
  imports: [...TAIGA_CONTROLS, AdaptAttrs, AdaptLiveRegion, NgTemplateOutlet],
  template: `
    <button
      tuiButton
      size="s"
      appearance="secondary"
      type="button"
      data-adapttable-part="header-rename-button"
      [attr.aria-label]="renameLabel()"
      [disabled]="editor.editing()"
      (click)="editor.begin()"
    >
      <span aria-hidden="true">✎</span>
    </button>
    @if (editor.editing()) {
      <!-- A native form: the rename editor holds its one value and its error. -->
      <form
        ngNoForm
        novalidate
        data-adapttable-part="header-rename-form"
        style="display: inline-flex; align-items: center; gap: 4px"
        (submit)="save($event)"
      >
        <label
          [attr.for]="editor.inputId"
          data-adapttable-part="header-rename-label"
        >
          {{ labels().columnName }}
        </label>
        <tui-textfield
          ><input
            tuiInput
            data-adapttable-part="header-rename-input"
            [adaptAttrs]="editor.inputAttrs()"
        /></tui-textfield>
        @if (editor.error(); as error) {
          <span
            [id]="editor.errorId"
            role="alert"
            data-adapttable-part="header-rename-error"
          >
            {{ error }}
          </span>
        }
        <button
          tuiButton
          size="s"
          appearance="secondary"
          type="submit"
          data-adapttable-part="header-rename-save"
        >
          {{ labels().saveColumnName }}
        </button>
        <button
          tuiButton
          size="s"
          appearance="secondary"
          type="button"
          data-adapttable-part="header-rename-cancel"
          (click)="editor.cancel()"
        >
          {{ labels().cancelColumnRename }}
        </button>
      </form>
    } @else {
      <ng-container [ngTemplateOutlet]="caption()" />
    }
    <div
      [adaptLiveRegion]="editor.announcement()"
      data-adapttable-part="header-rename-announcer"
      part="header-rename-announcer"
    ></div>
  `,
})
export class AdaptColumnHeaderRename {
  /** The column, its name, the rename and the caption it stands beside. */
  readonly props = input.required<ColumnHeaderRenameSlotProps>();

  /** The table's labels. */
  protected readonly labels = computed(() => this.props().labels);

  /** The header's caption, drawn while the name is not being edited. */
  protected readonly caption = computed(
    () => this.props().children as TemplateRef<unknown> | undefined
  );

  private readonly column = computed(() => ({
    key: this.props().columnKey,
    name: this.props().name,
    onRename: this.props().onRenameColumn,
    requiredMessage: this.labels().columnNameRequired,
    renamedMessage: this.labels().columnRenamed,
  }));

  /** The open editor. */
  protected readonly editor = injectColumnRenameEditor({
    column: this.column,
  });

  /** The pencil's accessible name. */
  protected readonly renameLabel = computed(
    () => `${this.labels().renameColumn}: ${this.props().name}`
  );

  /** Save from the form or Enter, and keep the keypress from sorting. */
  protected save(event: Event): void {
    event.preventDefault();
    this.editor.submit();
  }
}
