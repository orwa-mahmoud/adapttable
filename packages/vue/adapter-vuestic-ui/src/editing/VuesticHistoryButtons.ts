import {
  HistoryButtonsChrome,
  type UndoRedoControlProps,
} from "@adapttable/vue/adapter";
import { defineComponent } from "vue";

import { useClassNames } from "../classNamesContext";
import { vuesticButton } from "../controls/button";

export const VuesticHistoryButtons = defineComponent(
  (props: UndoRedoControlProps) => {
    const names = useClassNames();
    return () =>
      HistoryButtonsChrome({
        ...props,
        classNames: { ...names.value },
        slots: { Button: ({ label, attrs }) => vuesticButton(attrs, label) },
      });
  },
  {
    name: "VuesticHistoryButtons",
    props: [
      "onUndo",
      "onRedo",
      "canUndo",
      "canRedo",
      "undoLabel",
      "redoLabel",
      "labels",
      "classNames",
    ],
  }
);
