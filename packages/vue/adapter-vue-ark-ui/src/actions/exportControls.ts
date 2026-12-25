import type { ActionButton, ExportSlots } from "@adapttable/vue/adapter";
import { ProgressRange, ProgressRoot, ProgressTrack } from "@ark-ui/vue";
import { ark } from "@ark-ui/vue/factory";
import { h } from "vue";

import { arkButton } from "../controls/basic";

export const arkActionButton = ({ label, attrs, icon }: ActionButton) =>
  arkButton(attrs, [icon, label]);

export const arkExportControls = (
  names: Readonly<Record<string, string | undefined>> = {}
): ExportSlots => ({
  Button: ({ attrs, label, icon }) =>
    arkButton(attrs, [
      attrs["aria-busy"] === true
        ? h("span", {
            "data-adapttable-part": "export-spinner",
            class: ["adapttable-ark-ui-spinner", names.exportSpinner],
            "aria-hidden": true,
          })
        : icon,
      label,
    ]),
  Surface: (control) =>
    h(
      "section",
      {
        "data-adapttable-part": "export-progress-surface",
        class: names.exportProgress,
        role: "region",
        "aria-label": control.heading,
      },
      [
        h("h3", control.heading),
        control.status === "busy"
          ? h(
              ProgressRoot,
              {
                class: "adapttable-ark-ui-progress-root",
                max: 100,
                modelValue: control.progress ?? null,
              },
              {
                // Ark's track is the progress bar: it carries the role and
                // the value, so it carries the part and the name.
                default: () =>
                  h(
                    ProgressTrack,
                    {
                      "data-adapttable-part": "export-progress-bar",
                      class: [
                        "adapttable-ark-ui-progress",
                        names.exportProgressBar,
                      ],
                      "aria-label": control.progressLabel,
                    },
                    {
                      default: () =>
                        h(ProgressRange, {
                          class: "adapttable-ark-ui-progress-indicator",
                        }),
                    }
                  ),
              }
            )
          : null,
        control.message
          ? h(
              "p",
              {
                "data-adapttable-part": "export-progress-message",
                class: names.exportProgressMessage,
              },
              control.message
            )
          : null,
        control.error
          ? h(
              "p",
              {
                "data-adapttable-part": "export-progress-message",
                class: names.exportProgressMessage,
                role: "alert",
              },
              control.error
            )
          : null,
        h("div", { "data-adapttable-part": "export-progress-actions" }, [
          ...(
            [
              ["cancel", control.cancel],
              ["retry", control.retry],
              ["dismiss", control.dismiss],
            ] as const
          ).map(([key, action]) =>
            action
              ? arkButton(
                  {
                    key,
                    "data-adapttable-part": `export-progress-${key}`,
                    class: names.exportProgressButton,
                    onClick: action.onAction,
                  },
                  action.label
                )
              : null
          ),
          control.download
            ? h(
                ark.a,
                {
                  "data-adapttable-part": "export-progress-download",
                  class: names.exportProgressDownload,
                  href: control.download.url,
                  download: "",
                },
                { default: () => control.download?.label }
              )
            : null,
        ]),
      ]
    ),
});
