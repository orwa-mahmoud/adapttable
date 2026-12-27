import { h, type VNodeChild } from "vue";

import type { ExportSlots } from "./exportChrome";

/**
 * What an export says about itself: its message, and its error as an alert.
 *
 * @param props - What the binding hands the export's `Surface` slot.
 * @param className - The host's class for either line.
 * @returns The lines there are.
 *
 * @public
 */
export function exportMessages(
  props: Pick<Parameters<ExportSlots["Surface"]>[0], "message" | "error">,
  className: string | undefined
): VNodeChild[] {
  const line = (text: string | undefined, role?: "alert"): VNodeChild =>
    text
      ? h(
          "p",
          {
            role,
            "data-adapttable-part": "export-progress-message",
            class: className,
          },
          text
        )
      : null;
  return [line(props.message), line(props.error, "alert")];
}
