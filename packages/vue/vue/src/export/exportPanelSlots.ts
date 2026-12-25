/** The export button and its progress panel, around a library's elements. */
import { h, type VNodeChild } from "vue";

import type { Attrs } from "../attrs";
import type { ExportSlots } from "./exportChrome";
import { exportMessages } from "./exportMessages";

/** What a kit draws an export's button and progress with. @public */
export interface ExportPanelKit {
  readonly button: (attrs: Attrs, content: VNodeChild) => VNodeChild;
  /** The kit's class for the turning mark of a running export. */
  readonly spinnerClass: string;
  /** Draws the bar; `progress` is in percent, or absent while unknown. */
  readonly bar: (props: {
    readonly progress: number | undefined;
    readonly label: string;
    /** The class the host gives the bar. */
    readonly className: string | undefined;
  }) => VNodeChild;
  /** Draws a link of the library's own. */
  readonly link: (
    attrs: {
      readonly "data-adapttable-part": string;
      readonly class: string | undefined;
      readonly href: string;
      readonly download: string;
    },
    content: () => VNodeChild
  ) => VNodeChild;
}

/**
 * The slots of an export's button and of the panel that follows it.
 *
 * @param names - The host's class names.
 * @param kit - The kit's own button, bar and link.
 * @returns The export's slots.
 *
 * @public
 */
export function exportPanelSlots(
  names: Readonly<Record<string, string | undefined>>,
  kit: ExportPanelKit
): ExportSlots {
  return {
    Button: ({ attrs, label, icon }) =>
      kit.button(attrs, [
        attrs["aria-busy"] === true
          ? h("span", {
              "data-adapttable-part": "export-spinner",
              class: [kit.spinnerClass, names.exportSpinner],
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
            ? kit.bar({
                progress: control.progress,
                label: control.progressLabel,
                className: names.exportProgressBar,
              })
            : null,
          ...exportMessages(control, names.exportProgressMessage),
          h("div", { "data-adapttable-part": "export-progress-actions" }, [
            ...(
              [
                ["cancel", control.cancel],
                ["retry", control.retry],
                ["dismiss", control.dismiss],
              ] as const
            ).map(([key, action]) =>
              action
                ? kit.button(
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
              ? kit.link(
                  {
                    "data-adapttable-part": "export-progress-download",
                    class: names.exportProgressDownload,
                    href: control.download.url,
                    download: "",
                  },
                  () => control.download?.label
                )
              : null,
          ]),
        ]
      ),
  };
}
