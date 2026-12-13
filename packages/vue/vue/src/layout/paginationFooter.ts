/**
 * A kit's public pager component, kept in its own module so a table that
 * never places one loads none of it.
 */
import { resolveTableLabels } from "@adapttable/core/binding";
import { defineComponent } from "vue";

import {
  type PaginationFooterControls,
  type PaginationFooterProps,
  renderPaginationFooter,
} from "./paginationFooterChrome";

/**
 * A kit's public pager component, from the controls its table draws with.
 *
 * @param controls - The kit's select and button.
 * @returns The `PaginationFooter` component.
 *
 * @public
 */
export function createPaginationFooter(controls: PaginationFooterControls) {
  return defineComponent(
    (props: PaginationFooterProps) => () =>
      renderPaginationFooter(
        { ...props, labels: resolveTableLabels(props.labels) },
        controls
      ),
    {
      name: "PaginationFooter",
      props: [
        "ready",
        "defaultLimit",
        "page",
        "totalPages",
        "limit",
        "pageSizeOptions",
        "total",
        "fromIndex",
        "toIndex",
        "onPageChange",
        "onPageStep",
        "onLimitChange",
        "labels",
        "classNames",
      ],
    }
  );
}
