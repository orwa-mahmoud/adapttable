import {
  type ActionButton,
  type CommandPaletteSlots,
  type ContextMenuSlots,
  elementRef,
  type ExportSlots,
  type SidePanelSlots,
  toVueAttrs,
} from "@adapttable/vue/adapter";
import { h } from "vue";

import { SURFACE_BORDER } from "../overlayPlacement";
import { NativeContextMenuSurface } from "./NativeContextMenuSurface";
import { NativePaletteSurface } from "./NativePaletteSurface";
export const nativeActionButton = ({ label, attrs, icon }: ActionButton) =>
  h("button", attrs, [icon, label]);
export const nativePaletteSlots = (
  names: () => Readonly<Record<string, string | undefined>> = () => ({})
): CommandPaletteSlots => ({
  Surface: (props) => h(NativePaletteSurface, { ...props }),
  Input: ({ inputProps }) => {
    const { onChange, ref, ...attrs } = inputProps;
    return h("input", {
      ...toVueAttrs(attrs),
      class: names().commandInput,
      ref: elementRef(ref),
      onInput: (event: Event) => {
        if (event.target instanceof HTMLInputElement)
          onChange(event.target.value);
      },
    });
  },
  Item: (props) =>
    h(
      "button",
      {
        ...toVueAttrs(props.itemProps),
        class: names().commandItem,
        type: "button",
        tabindex: -1,
        disabled: props.command.disabled,
      },
      props.command.label
    ),
  Empty: (props) =>
    h(
      "p",
      { "data-adapttable-part": "command-empty", class: names().commandEmpty },
      props.message
    ),
});
export const nativeContextMenuSlots = (
  names: Readonly<Record<string, string | undefined>> = {}
): ContextMenuSlots => ({
  Surface: (props) => h(NativeContextMenuSurface, { ...props }),
  Item: ({ item, onSelect }) =>
    h(
      "button",
      {
        type: "button",
        role: "menuitem",
        tabindex: -1,
        disabled: item.disabled,
        "aria-disabled": item.disabled,
        "data-danger": item.danger ? "" : undefined,
        "data-adapttable-part": "context-menu-item",
        class: names.contextMenuItem,
        onClick: onSelect,
      },
      item.label
    ),
  Separator: () =>
    h("hr", {
      role: "separator",
      "data-adapttable-part": "context-menu-separator",
      class: names.contextMenuSeparator,
    }),
});
export const nativeSidePanelSlots = (
  names: Readonly<Record<string, string | undefined>> = {}
): SidePanelSlots => ({
  Frame: (props) =>
    h(
      "aside",
      {
        "data-adapttable-part": "side-panel",
        class: props.className,
        "data-side": props.side,
        style: { minWidth: "min(18rem,100%)", maxWidth: "100%" },
      },
      [props.children]
    ),
  Tab: (props) =>
    h(
      "button",
      { ...toVueAttrs(props.buttonProps), class: names.sidePanelTab },
      props.panel.label
    ),
  Close: (props) =>
    h(
      "button",
      {
        type: "button",
        "aria-label": props.label,
        "data-adapttable-part": "side-panel-close",
        class: names.sidePanelClose,
        onClick: props.onClose,
      },
      props.label
    ),
});
export const nativeExportSlots = (
  names: Readonly<Record<string, string | undefined>> = {}
): ExportSlots => ({
  Button: ({ attrs, label, icon }) =>
    h("button", attrs, [
      attrs["aria-busy"] === true
        ? h(
            "svg",
            {
              "data-adapttable-part": "export-spinner",
              class: names.exportSpinner,
              viewBox: "0 0 24 24",
              width: 16,
              height: 16,
              "aria-hidden": "true",
              focusable: "false",
            },
            [
              h("circle", {
                cx: 12,
                cy: 12,
                r: 9,
                fill: "none",
                stroke: "currentColor",
                "stroke-width": 3,
                opacity: 0.2,
              }),
              h("path", {
                d: "M12 3a9 9 0 0 1 9 9",
                fill: "none",
                stroke: "currentColor",
                "stroke-width": 3,
              }),
            ]
          )
        : icon,
      label,
    ]),
  Surface: (props) =>
    h(
      "section",
      {
        "data-adapttable-part": "export-progress-surface",
        class: names.exportProgress,
        role: "region",
        "aria-label": props.heading,
        // It floats over the rows, so without a class it still needs a ground.
        style: names.exportProgress
          ? undefined
          : {
              padding: "1rem",
              border: SURFACE_BORDER,
              borderRadius: "8px",
              background: "Canvas",
              color: "CanvasText",
              boxShadow: "0 8px 28px rgb(0 0 0 / 18%)",
            },
      },
      [
        h("h3", { style: { margin: 0, fontSize: "1rem" } }, props.heading),
        props.status === "busy"
          ? h("progress", {
              "data-adapttable-part": "export-progress-bar",
              class: names.exportProgressBar,
              max: 100,
              value: props.progress,
              "aria-label": props.progressLabel,
            })
          : null,
        props.message
          ? h(
              "p",
              {
                "data-adapttable-part": "export-progress-message",
                class: names.exportProgressMessage,
              },
              props.message
            )
          : null,
        props.error
          ? h(
              "p",
              {
                "data-adapttable-part": "export-progress-message",
                class: names.exportProgressMessage,
                role: "alert",
              },
              props.error
            )
          : null,
        h("div", { "data-adapttable-part": "export-progress-actions" }, [
          ...(
            [
              [
                props.cancel,
                {
                  key: "cancel",
                  "data-adapttable-part": "export-progress-cancel",
                },
              ],
              [
                props.retry,
                {
                  key: "retry",
                  "data-adapttable-part": "export-progress-retry",
                },
              ],
              [
                props.dismiss,
                {
                  key: "dismiss",
                  "data-adapttable-part": "export-progress-dismiss",
                },
              ],
            ] as const
          ).map(([action, identity]) =>
            action
              ? h(
                  "button",
                  {
                    ...identity,
                    type: "button",
                    class: names.exportProgressButton,
                    onClick: action.onAction,
                  },
                  action.label
                )
              : null
          ),
          props.download
            ? h(
                "a",
                {
                  "data-adapttable-part": "export-progress-download",
                  class: names.exportProgressDownload,
                  href: props.download.url,
                  download: "",
                },
                props.download.label
              )
            : null,
        ]),
      ]
    ),
});
