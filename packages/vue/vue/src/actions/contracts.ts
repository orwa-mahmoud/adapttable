/** Lightweight control channels. Importing the shell does not install actions. */
import type {
  BulkAction,
  Command,
  ContextMenuItem,
  ContextMenuPoint,
  Direction,
  Shortcut,
  TableLabels,
} from "@adapttable/core";
import {
  type BulkBarModel,
  type ExportHandlerState,
  featureSlotKey,
  featureStateKey,
  type UndoRedoToolbarProps,
} from "@adapttable/core/binding";
import type { Component, MaybeRefOrGetter, VNodeChild } from "vue";

import type { Attrs } from "../attrs";

export interface ActionPresentation {
  readonly labels: Required<TableLabels>;
  readonly dir: Direction;
  readonly classNames?: Readonly<Record<string, string | undefined>>;
  readonly container?: HTMLElement;
}
export interface ActionButton {
  readonly icon?: VNodeChild;
  readonly label: string;
  readonly attrs: Attrs;
}
export interface BulkActionsModel {
  readonly count: number;
  readonly pending: string | null;
  readonly error: string | null;
  readonly banner: BulkBarModel;
  readonly actions: readonly BulkAction[];
  readonly disabledReason: (action: BulkAction) => string | undefined;
  readonly run: (action: BulkAction) => void;
  readonly clear: () => void;
  readonly selectAllMatching: () => void;
}
export interface CommandPaletteOptions {
  readonly commands?: readonly Command[];
  readonly shortcuts?: readonly Shortcut[];
  readonly open?: MaybeRefOrGetter<boolean>;
  readonly onOpenChange?: (open: boolean) => void;
  readonly button?: boolean;
}
export interface CommandPaletteModel {
  readonly open: boolean;
  readonly button: boolean;
  readonly commands: readonly Command[];
  readonly show: () => void;
  readonly close: () => void;
}
export interface ContextMenuModel {
  readonly at: ContextMenuPoint | null;
  readonly items: readonly ContextMenuItem[];
  readonly close: () => void;
}
export interface SidePanelPanel {
  readonly key: string;
  readonly label: string;
  readonly content: VNodeChild | (() => VNodeChild);
}
export interface SidePanelOptions {
  readonly panels: readonly SidePanelPanel[];
  readonly open: MaybeRefOrGetter<string | null>;
  readonly onOpenChange: (key: string | null) => void;
  readonly side?: "start" | "end";
}
export interface SidePanelControlModel extends Omit<SidePanelOptions, "open"> {
  readonly open: string | null;
}
export const BULK_ACTIONS_MODEL = featureStateKey<BulkActionsModel>(
  "vue-bulk-actions-model"
);
export const COMMAND_PALETTE_MODEL = featureStateKey<CommandPaletteModel>(
  "vue-command-palette-model"
);
export const CONTEXT_MENU_MODEL = featureStateKey<ContextMenuModel>(
  "vue-context-menu-model"
);
/**
 * Where the side panel's model is read. A feature publishes it through
 * `SIDE_PANEL_MODEL`, which brings the layout with it.
 */
export const SIDE_PANEL_STATE = featureStateKey<SidePanelControlModel>(
  "vue-side-panel-model"
);
/**
 * The component that lays the table out beside its side panel. It is
 * published with the side panel's model, so a table without one does not
 * load the layout.
 */
export const SIDE_PANEL_LAYOUT = featureStateKey<Component>(
  "vue-side-panel-layout"
);
export const EXPORT_MODEL =
  featureStateKey<ExportHandlerState>("vue-export-model");
export const PRINT_MODEL = featureStateKey<(() => void) | undefined>(
  "vue-print-model"
);
export const BULK_ACTIONS_CONTROL = featureSlotKey<
  ActionPresentation & { readonly model: BulkActionsModel }
>("vue-bulk-actions-control");
export const COMMAND_PALETTE_CONTROL = featureSlotKey<
  ActionPresentation & { readonly model: CommandPaletteModel }
>("vue-command-palette-control");
export const CONTEXT_MENU_CONTROL = featureSlotKey<
  ActionPresentation & { readonly model: ContextMenuModel }
>("vue-context-menu-control");
export const SIDE_PANEL_CONTROL = featureSlotKey<
  ActionPresentation & { readonly model: SidePanelControlModel }
>("vue-side-panel-control");
export const EXPORT_CONTROL = featureSlotKey<
  ActionPresentation & { readonly model: ExportHandlerState }
>("vue-export-control");
export const PRINT_CONTROL = featureSlotKey<
  ActionPresentation & { readonly onPrint: () => void }
>("vue-print-control");

/**
 * What the undo and redo buttons draw from.
 *
 * @public
 */
export interface UndoRedoControlProps extends UndoRedoToolbarProps {
  /** The table's resolved labels. */
  readonly labels: Required<TableLabels>;
  /** The table's class map. */
  readonly classNames?: Readonly<Record<string, string | undefined>>;
}
export const UNDO_REDO_CONTROL = featureSlotKey<UndoRedoControlProps>(
  "vue-undo-redo-control"
);
