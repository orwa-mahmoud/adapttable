import { h, type VNode } from "vue";

/**
 * The line that says a filter's choices did not load, where the filter is. The
 * reason goes to the development log, never to the reader.
 *
 * @param text - What the line says, in the table's language.
 * @param attrs - Its id and class.
 */
export function optionsErrorLine(
  text: string,
  attrs: { readonly id?: string; readonly class?: string }
): VNode {
  return h(
    "span",
    {
      ...attrs,
      key: "options-error",
      role: "status",
      "data-adapttable-part": "filter-options-error",
      style: { gridColumn: "1 / -1", overflowWrap: "anywhere" },
    },
    text
  );
}
