import {
  DesktopTableChrome,
  type TableChromeClassNames,
  type TableChromeSlots,
  type UseDataTableShellResult,
  withProps,
} from "@adapttable/vue/adapter";
import { BCard } from "bootstrap-vue-next";
import { h, type VNodeChild } from "vue";

/** Semantic table rendering preserves prepared native cell/row contracts. */
export const BvnDesktopTable = /* @__PURE__ */ withProps(
  function BvnDesktopTable<TRow>(props: {
    readonly model: UseDataTableShellResult<TRow>["desktop"]["value"];
    readonly controls: TableChromeSlots<TRow>;
    readonly classNames?: TableChromeClassNames;
  }): VNodeChild {
    return h(
      BCard,
      {
        class: "adapttable-bootstrap-vue-next-table",
        noBody: true,
      },
      {
        default: () =>
          DesktopTableChrome({
            model: props.model,
            slots: props.controls,
            classNames: props.classNames,
          }),
      }
    );
  },
  ["model", "controls", "classNames"]
);
