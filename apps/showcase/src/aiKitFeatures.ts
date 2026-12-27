/**
 * Kit factories for the AI playground — the same entry points a consumer
 * imports, not a copied control set. Each kit's set is fetched with that kit.
 */
import { kitResource } from "./kitResource";

const loadMantine = async () => {
  const [main, edit, filter, assistant, grouping, pinning, menu, bulk] =
    await Promise.all([
      import("@adapttable/mantine"),
      import("@adapttable/mantine/editing"),
      import("@adapttable/mantine/filters"),
      import("@adapttable/mantine/assistant"),
      import("@adapttable/mantine/grouping-panel"),
      import("@adapttable/mantine/row-pinning"),
      import("@adapttable/mantine/column-menu"),
      import("@adapttable/mantine/bulk-actions"),
    ]);
  return {
    approval: main.agentApproval,
    editing: edit.editing,
    rowEditing: edit.rowEditing,
    batch: edit.batchEditing,
    history: edit.editHistory,
    undo: edit.undoRedoButtons,
    filters: filter.filters,
    Assistant: assistant.TableAssistant,
    grouping: grouping.groupingPanel,
    rowPinning: pinning.rowPinning,
    columnMenu: menu.columnMenu,
    bulkActions: bulk.bulkActions,
  };
};

/** What every kit brings to the AI playground, under one set of names. */
export type AiKitFeatures = Awaited<ReturnType<typeof loadMantine>>;

export const AI_KIT_FEATURES = kitResource<AiKitFeatures>({
  mantine: loadMantine,
  mui: async () => {
    const [main, edit, filter, assistant, grouping, pinning, menu, bulk] =
      await Promise.all([
        import("@adapttable/mui"),
        import("@adapttable/mui/editing"),
        import("@adapttable/mui/filters"),
        import("@adapttable/mui/assistant"),
        import("@adapttable/mui/grouping-panel"),
        import("@adapttable/mui/row-pinning"),
        import("@adapttable/mui/column-menu"),
        import("@adapttable/mui/bulk-actions"),
      ]);
    return {
      approval: main.agentApproval,
      editing: edit.editing,
      rowEditing: edit.rowEditing,
      batch: edit.batchEditing,
      history: edit.editHistory,
      undo: edit.undoRedoButtons,
      filters: filter.filters,
      Assistant: assistant.TableAssistant,
      grouping: grouping.groupingPanel,
      rowPinning: pinning.rowPinning,
      columnMenu: menu.columnMenu,
      bulkActions: bulk.bulkActions,
    };
  },
  chakra: async () => {
    const [main, edit, filter, assistant, grouping, pinning, menu, bulk] =
      await Promise.all([
        import("@adapttable/chakra"),
        import("@adapttable/chakra/editing"),
        import("@adapttable/chakra/filters"),
        import("@adapttable/chakra/assistant"),
        import("@adapttable/chakra/grouping-panel"),
        import("@adapttable/chakra/row-pinning"),
        import("@adapttable/chakra/column-menu"),
        import("@adapttable/chakra/bulk-actions"),
      ]);
    return {
      approval: main.agentApproval,
      editing: edit.editing,
      rowEditing: edit.rowEditing,
      batch: edit.batchEditing,
      history: edit.editHistory,
      undo: edit.undoRedoButtons,
      filters: filter.filters,
      Assistant: assistant.TableAssistant,
      grouping: grouping.groupingPanel,
      rowPinning: pinning.rowPinning,
      columnMenu: menu.columnMenu,
      bulkActions: bulk.bulkActions,
    };
  },
  antd: async () => {
    const [main, edit, filter, assistant, grouping, pinning, menu, bulk] =
      await Promise.all([
        import("@adapttable/antd"),
        import("@adapttable/antd/editing"),
        import("@adapttable/antd/filters"),
        import("@adapttable/antd/assistant"),
        import("@adapttable/antd/grouping-panel"),
        import("@adapttable/antd/row-pinning"),
        import("@adapttable/antd/column-menu"),
        import("@adapttable/antd/bulk-actions"),
      ]);
    return {
      approval: main.agentApproval,
      editing: edit.editing,
      rowEditing: edit.rowEditing,
      batch: edit.batchEditing,
      history: edit.editHistory,
      undo: edit.undoRedoButtons,
      filters: filter.filters,
      Assistant: assistant.TableAssistant,
      grouping: grouping.groupingPanel,
      rowPinning: pinning.rowPinning,
      columnMenu: menu.columnMenu,
      bulkActions: bulk.bulkActions,
    };
  },
  radix: async () => {
    const [main, edit, filter, assistant, grouping, pinning, menu, bulk] =
      await Promise.all([
        import("@adapttable/radix"),
        import("@adapttable/radix/editing"),
        import("@adapttable/radix/filters"),
        import("@adapttable/radix/assistant"),
        import("@adapttable/radix/grouping-panel"),
        import("@adapttable/radix/row-pinning"),
        import("@adapttable/radix/column-menu"),
        import("@adapttable/radix/bulk-actions"),
      ]);
    return {
      approval: main.agentApproval,
      editing: edit.editing,
      rowEditing: edit.rowEditing,
      batch: edit.batchEditing,
      history: edit.editHistory,
      undo: edit.undoRedoButtons,
      filters: filter.filters,
      Assistant: assistant.TableAssistant,
      grouping: grouping.groupingPanel,
      rowPinning: pinning.rowPinning,
      columnMenu: menu.columnMenu,
      bulkActions: bulk.bulkActions,
    };
  },
  "base-ui": async () => {
    const [main, edit, filter, assistant, grouping, pinning, menu, bulk] =
      await Promise.all([
        import("@adapttable/base-ui"),
        import("@adapttable/base-ui/editing"),
        import("@adapttable/base-ui/filters"),
        import("@adapttable/base-ui/assistant"),
        import("@adapttable/base-ui/grouping-panel"),
        import("@adapttable/base-ui/row-pinning"),
        import("@adapttable/base-ui/column-menu"),
        import("@adapttable/base-ui/bulk-actions"),
      ]);
    return {
      approval: main.agentApproval,
      editing: edit.editing,
      rowEditing: edit.rowEditing,
      batch: edit.batchEditing,
      history: edit.editHistory,
      undo: edit.undoRedoButtons,
      filters: filter.filters,
      Assistant: assistant.TableAssistant,
      grouping: grouping.groupingPanel,
      rowPinning: pinning.rowPinning,
      columnMenu: menu.columnMenu,
      bulkActions: bulk.bulkActions,
    };
  },
  shadcn: async () => {
    const [main, edit, filter, assistant, grouping, pinning, menu, bulk] =
      await Promise.all([
        import("@adapttable/shadcn"),
        import("@adapttable/shadcn/editing"),
        import("@adapttable/shadcn/filters"),
        import("@adapttable/shadcn/assistant"),
        import("@adapttable/shadcn/grouping-panel"),
        import("@adapttable/shadcn/row-pinning"),
        import("@adapttable/shadcn/column-menu"),
        import("@adapttable/shadcn/bulk-actions"),
      ]);
    return {
      approval: main.agentApproval,
      editing: edit.editing,
      rowEditing: edit.rowEditing,
      batch: edit.batchEditing,
      history: edit.editHistory,
      undo: edit.undoRedoButtons,
      filters: filter.filters,
      Assistant: assistant.TableAssistant,
      grouping: grouping.groupingPanel,
      rowPinning: pinning.rowPinning,
      columnMenu: menu.columnMenu,
      bulkActions: bulk.bulkActions,
    };
  },
  tailwind: async () => {
    const [main, edit, filter, assistant, grouping, pinning, menu, bulk] =
      await Promise.all([
        import("@adapttable/unstyled"),
        import("@adapttable/unstyled/editing"),
        import("@adapttable/unstyled/filters"),
        import("@adapttable/unstyled/assistant"),
        import("@adapttable/unstyled/grouping-panel"),
        import("@adapttable/unstyled/row-pinning"),
        import("@adapttable/unstyled/column-menu"),
        import("@adapttable/unstyled/bulk-actions"),
      ]);
    return {
      approval: main.agentApproval,
      editing: edit.editing,
      rowEditing: edit.rowEditing,
      batch: edit.batchEditing,
      history: edit.editHistory,
      undo: edit.undoRedoButtons,
      filters: filter.filters,
      Assistant: assistant.TableAssistant,
      grouping: grouping.groupingPanel,
      rowPinning: pinning.rowPinning,
      columnMenu: menu.columnMenu,
      bulkActions: bulk.bulkActions,
    };
  },
});
