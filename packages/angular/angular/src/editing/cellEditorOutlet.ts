/**
 * The editor an open cell shows: the column's own, for `editor: { type:
 * "custom", render }`, or the kit's.
 *
 * A custom editor's `render` returns what Angular draws, a template or a
 * component, and both are handed the editor's controls the way a column's
 * `cell` is handed its value.
 */
import type { CustomCellEditorCtrl } from "@adapttable/core/binding";
import { isCustomEditor } from "@adapttable/core/editing";
import { NgComponentOutlet, NgTemplateOutlet } from "@angular/common";
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  TemplateRef,
  type Type,
} from "@angular/core";

import { resolveRenderer } from "../cellRendering";
import { AdaptControl } from "../control";
import type { LabeledEditableCellEditorCtrl } from "./editableCellShared";

/**
 * What ends a custom editor's edit, and the question it may wait on.
 *
 * @public
 */
export type CustomEditorMoves = Pick<
  CustomCellEditorCtrl,
  "commit" | "cancel" | "conflict"
>;

/** Whether a custom editor's `render` returned something Angular draws. */
function isRenderer(
  content: unknown
): content is TemplateRef<object> | Type<unknown> {
  return content instanceof TemplateRef || typeof content === "function";
}

/** Draws the open cell's editor. @internal */
@Component({
  selector: "adapt-cell-editor-outlet",
  imports: [AdaptControl, NgComponentOutlet, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  template: `
    @if (custom(); as content) {
      @if (content.template; as template) {
        <ng-container
          [ngTemplateOutlet]="template"
          [ngTemplateOutletContext]="context()"
        />
      } @else {
        <ng-container
          [ngComponentOutlet]="content.component"
          [ngComponentOutletInputs]="content.inputs"
        />
      }
    } @else {
      <ng-container [adaptControl]="editor()" [adaptControlProps]="ctrl()" />
    }
  `,
})
export class AdaptCellEditorOutlet {
  /** The kit's editor. */
  readonly editor = input.required<Type<unknown>>();
  /** The cell's controls. */
  readonly ctrl = input.required<LabeledEditableCellEditorCtrl>();
  /** What ends the edit. */
  readonly moves = input.required<CustomEditorMoves>();

  private readonly customCtrl = computed((): CustomCellEditorCtrl => {
    const ctrl = this.ctrl();
    return {
      draft: ctrl.draft,
      setDraft: ctrl.setDraft,
      ...this.moves(),
      onKeyDown: ctrl.onEditorKeyDown,
      onBlur: ctrl.commitOnBlur,
      focusRef: ctrl.focusRef,
      label: ctrl.label,
      error: ctrl.error,
      validating: ctrl.validating,
      errorId: ctrl.errorId,
    };
  });
  /** What the editor's template or component receives. */
  protected readonly context = computed(() => {
    const ctrl = this.customCtrl();
    return { $implicit: ctrl, ctrl, ...ctrl };
  });
  /** The column's own editor, resolved. */
  protected readonly custom = computed(() => {
    const { editor } = this.ctrl();
    if (!isCustomEditor(editor)) return null;
    const content: unknown = editor.render(this.customCtrl());
    return isRenderer(content)
      ? resolveRenderer(content, this.context())
      : null;
  });
}
