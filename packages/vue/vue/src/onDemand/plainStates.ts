/** The surface's states in plain markup, with the kit's own button. */
import { Fragment, h, type VNode, type VNodeChild } from "vue";

import type { Attrs } from "../attrs";
import type {
  SurfaceEmptyProps,
  SurfaceErrorProps,
} from "../layout/dataTableSurfaceChrome";

/** The kit's button, as the surface draws it. */
export type StateButton = (props: {
  readonly attrs: Attrs;
  readonly content: VNodeChild;
}) => VNodeChild;

/** Why nothing shows, and the button that clears search and filters. */
export function plainEmpty(
  { message, clear }: Pick<SurfaceEmptyProps, "message" | "clear">,
  button: StateButton
): VNode[] {
  return [
    h(Fragment, null, [
      message,
      clear ? button({ attrs: clear.attrs, content: clear.label }) : null,
    ]),
  ];
}

/** A server's message can be one long word, such as an address. */
const DETAIL_STYLE = { display: "block", overflowWrap: "anywhere" } as const;

/** That loading failed, what to do, and the button that loads again. */
export function plainError(
  { title, message, detail, retry }: Omit<SurfaceErrorProps, "attrs">,
  button: StateButton
): VNode[] {
  return [
    h("strong", title),
    h("p", message),
    h(Fragment, null, [
      detail ? h("small", { style: DETAIL_STYLE }, detail) : null,
      retry ? button({ attrs: retry.attrs, content: retry.label }) : null,
    ]),
  ];
}
