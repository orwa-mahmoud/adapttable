import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import type { TableFeature } from "@adapttable/vue/adapter";
import {
  useFilter,
  usePagination,
  useSearch,
  useSort,
  useTableLink,
  useViews,
  views,
} from "@adapttable/vue/features";
import { expect } from "vitest";
import { createApp, defineComponent, h } from "vue";

import { settle, type VueKitTable } from "./harness";

/** A Vue kit as the shared suite for controls beside its preset drives it. */
export interface VueLinkStandardKit extends VueKitTable {
  /** The kit's standard features. */
  readonly standardFeatures: () => readonly TableFeature<Row>[];
}

interface Row {
  id: string;
  name: string;
}
const ROWS: readonly Row[] = ["ada", "bea", "cy"].map((id) => ({
  id,
  name: id,
}));
type Link = ReturnType<typeof useTableLink<Row>>;

/** Each control a page binds through the link, and what it reads of it. */
const CONTROLS: Readonly<Record<string, (link: Link) => () => string>> = {
  useSort: (link) => {
    const sort = useSort(link);
    return () => String(sort.options.length);
  },
  useFilter: (link) => {
    const filter = useFilter(link, "name");
    return () => String(filter.options.length);
  },
  usePagination: (link) => {
    const pagination = usePagination(link);
    return () => String(pagination.totalPages);
  },
  useViews: (link) => {
    const modes = useViews(link);
    return () => JSON.stringify(modes);
  },
  useSearch: (link) => {
    const search = useSearch(link);
    return () => JSON.stringify(search);
  },
};

/** More draws than any page needs; one without end would hang the page. */
const TOO_MANY = 40;

/**
 * A page that binds one control through a table link and draws the kit's
 * standard table in the same component finishes drawing.
 *
 * @param kit - The kit's table and preset.
 * @returns The tests, in order.
 */
export function linkStandardTests(
  kit: VueLinkStandardKit
): readonly ConformanceTest[] {
  return collectConformanceTests(({ it }) => {
    it.each(Object.keys(CONTROLS))(
      "finishes drawing with %s beside the standard table",
      async (name) => {
        let draws = 0;
        const Page = defineComponent(() => {
          const link = useTableLink<Row>();
          const read = CONTROLS[name]!(link);
          return () => {
            draws += 1;
            if (draws > TOO_MANY) return [h("p", "drawing without end")];
            return [
              h("output", read()),
              h(kit.DataTable, {
                data: ROWS,
                columns: [
                  {
                    key: "name",
                    header: "Name",
                    sortable: true,
                    filter: "text",
                  },
                ],
                rowKey: (row: Row) => row.id,
                features: [kit.standardFeatures(), views<Row>(), link.feature],
              }),
            ];
          };
        });
        const root = document.createElement("div");
        document.body.append(root);
        const app = createApp(Page);
        kit.install?.(app);
        app.mount(root);
        try {
          await settle();
          expect(draws).toBeLessThan(10);
          expect(root.querySelectorAll("[data-row-id]")).toHaveLength(3);
        } finally {
          app.unmount();
          root.remove();
        }
      }
    );
  });
}
