/**
 * A kit's public pager component, kept in its own module so a table that
 * never places one loads none of it.
 */
import { resolveTableLabels } from "@adapttable/core/binding";
import { defineComponent, type PropType } from "vue";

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
      props: {
        ready: { type: Boolean, default: undefined },
        defaultLimit: Number,
        page: { type: Number, required: true },
        totalPages: { type: Number, required: true },
        limit: { type: Number, required: true },
        pageSizeOptions: {
          type: Array as PropType<PaginationFooterProps["pageSizeOptions"]>,
          required: true,
        },
        total: Number,
        fromIndex: { type: Number, required: true },
        toIndex: { type: Number, required: true },
        onPageChange: {
          type: Function as PropType<PaginationFooterProps["onPageChange"]>,
          required: true,
        },
        onPageStep: Function as PropType<PaginationFooterProps["onPageStep"]>,
        onLimitChange: {
          type: Function as PropType<PaginationFooterProps["onLimitChange"]>,
          required: true,
        },
        labels: Object as PropType<PaginationFooterProps["labels"]>,
        classNames: Object as PropType<PaginationFooterProps["classNames"]>,
      },
    }
  );
}
