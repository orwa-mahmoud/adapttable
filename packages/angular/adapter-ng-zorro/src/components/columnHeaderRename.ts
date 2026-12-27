/**
 * Direct rename of a column from its header: a pencil, then the name field,
 * over the binding's rename editor.
 */
import {
  AdaptAttrs,
  AdaptLiveRegion,
  type ColumnHeaderRenameSlotProps,
  injectColumnRenameEditor,
} from "@adapttable/angular/adapter";
import { NgTemplateOutlet } from "@angular/common";
import { Component, computed, input, type TemplateRef } from "@angular/core";
import { NzButtonModule } from "ng-zorro-antd/button";
import { NzInputModule } from "ng-zorro-antd/input";
import { NzTypographyModule } from "ng-zorro-antd/typography";

/**
 * The header's caption, replaced by the name field while a rename is open.
 *
 * The host's `onRename` is the layout's `setName`, which keeps the name and
 * tells the host.
 */
@Component({
  selector: "adapt-column-header-rename",
  imports: [
    AdaptAttrs,
    AdaptLiveRegion,
    NgTemplateOutlet,
    NzButtonModule,
    NzInputModule,
    NzTypographyModule,
  ],
  template: `
    <button
      nz-button
      nzSize="small"
      nzType="text"
      type="button"
      data-adapttable-part="header-rename-button"
      [attr.aria-label]="renameLabel()"
      [disabled]="editor.editing()"
      (click)="$event.stopPropagation(); editor.begin()"
      (keydown)="$event.stopPropagation()"
    >
      <span aria-hidden="true">✎</span>
    </button>
    @if (editor.editing()) {
      <form
        data-adapttable-part="header-rename-form"
        style="display: inline-flex; align-items: center; gap: 4px"
        (submit)="save($event)"
        (click)="$event.stopPropagation()"
        (keydown)="$event.stopPropagation()"
      >
        <label
          [attr.for]="editor.inputId"
          data-adapttable-part="header-rename-label"
        >
          {{ labels().columnName }}
        </label>
        <input
          nz-input
          nzSize="small"
          data-adapttable-part="header-rename-input"
          [adaptAttrs]="editor.inputAttrs()"
        />
        @if (editor.error(); as error) {
          <span
            nz-typography
            nzType="danger"
            [id]="editor.errorId"
            role="alert"
            data-adapttable-part="header-rename-error"
          >
            {{ error }}
          </span>
        }
        <button
          nz-button
          nzSize="small"
          nzType="primary"
          type="submit"
          data-adapttable-part="header-rename-save"
        >
          <span>{{ labels().saveColumnName }} </span>
        </button>
        <button
          nz-button
          nzSize="small"
          nzType="text"
          type="button"
          data-adapttable-part="header-rename-cancel"
          (click)="editor.cancel()"
        >
          <span>{{ labels().cancelColumnRename }} </span>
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
