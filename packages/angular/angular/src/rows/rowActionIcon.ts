/**
 * An action's icon, colour and state, as an Angular kit draws them.
 *
 * @packageDocumentation
 */
import type { BulkAction, RowAction } from "@adapttable/core";
import {
  isDangerColor,
  resolveDisabledReason,
  visibleRowActions,
} from "@adapttable/core/binding";
import { NgComponentOutlet, NgTemplateOutlet } from "@angular/common";
import {
  ChangeDetectionStrategy,
  Component,
  input,
  reflectComponentType,
  TemplateRef,
  type Type,
} from "@angular/core";

/**
 * The host's icon for an action: a template, a standalone component, or a
 * text glyph such as an emoji.
 *
 * @public
 */
export type RowActionIcon =
  | {
      readonly template: TemplateRef<unknown>;
      readonly component?: never;
      readonly text?: never;
    }
  | {
      readonly component: Type<unknown>;
      readonly template?: never;
      readonly text?: never;
    }
  | {
      readonly text: string;
      readonly template?: never;
      readonly component?: never;
    };

/**
 * The host's icon for an action. A strip of row actions draws an icon-only
 * button with it, which the label names; a menu and the selection bar draw it
 * before the label.
 *
 * @param action - The action.
 * @returns The icon, or `null` when the action has none.
 * @public
 */
export function rowActionIcon(
  action: Pick<RowAction<never> | BulkAction, "icon">
): RowActionIcon | null {
  const icon = action.icon;
  if (icon instanceof TemplateRef) return { template: icon };
  if (typeof icon === "string" && icon.trim() !== "") return { text: icon };
  if (typeof icon === "function" && reflectComponentType(icon as Type<unknown>))
    return { component: icon as Type<unknown> };
  return null;
}

/**
 * Draws an action's icon. The action's label names the control, so the icon
 * is hidden from assistive technology.
 *
 * @public
 */
@Component({
  selector: "adapt-action-icon",
  imports: [NgComponentOutlet, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "aria-hidden": "true", style: "display: contents" },
  template: `
    @if (icon().template; as template) {
      <ng-container [ngTemplateOutlet]="template" />
    } @else if (icon().component; as component) {
      <ng-container [ngComponentOutlet]="component" />
    } @else {
      {{ icon().text }}
    }
  `,
})
export class AdaptActionIcon {
  /** The icon {@link rowActionIcon} found. */
  readonly icon = input.required<RowActionIcon>();
}

/**
 * One action with what a kit's button shows of it.
 *
 * @public
 */
export interface ActionItem<TAction> {
  /** The host's action. */
  readonly action: TAction;
  /** Its icon, or `null`. */
  readonly icon: RowActionIcon | null;
  /** Whether its colour asks for the kit's danger look. */
  readonly danger: boolean;
  /** Why it cannot run, when the host says so. */
  readonly reason: string | undefined;
  /** Whether it cannot run. */
  readonly disabled: boolean;
}

/**
 * The actions a row shows, in order.
 *
 * @public
 */
export function rowActionItems<TRow>(
  actions: readonly RowAction<TRow>[],
  row: TRow
): readonly ActionItem<RowAction<TRow>>[] {
  return visibleRowActions(actions, row).map((action) => {
    const reason = resolveDisabledReason(action.disabledReason?.(row));
    return {
      action,
      icon: rowActionIcon(action),
      danger: isDangerColor(action.color),
      reason,
      disabled: reason !== undefined || (action.isDisabled?.(row) ?? false),
    };
  });
}

/**
 * The selection bar's actions, in order.
 *
 * @public
 */
export function bulkActionItems<TAction extends BulkAction>(
  actions: readonly TAction[],
  ids: readonly string[]
): readonly ActionItem<TAction>[] {
  return actions.map((action) => {
    const reason = resolveDisabledReason(action.disabledReason?.([...ids]));
    return {
      action,
      icon: rowActionIcon(action),
      danger: isDangerColor(action.color),
      reason,
      disabled: reason !== undefined,
    };
  });
}
