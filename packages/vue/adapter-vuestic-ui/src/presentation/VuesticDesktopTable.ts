import {
  DesktopTableChrome,
  type TableChromeClassNames,
  type TableChromeSlots,
  type UseDataTableShellResult,
  withProps,
} from "@adapttable/vue/adapter";
import { h, type VNodeChild } from "vue";
import { VaCard, VaCardContent } from "vuestic-ui";

/** Semantic table rendering preserves prepared native cell/row contracts. */
export const VuesticDesktopTable = /* @__PURE__ */ withProps(
  function VuesticDesktopTable<TRow>(props: {
    readonly model: UseDataTableShellResult<TRow>["desktop"]["value"];
    readonly controls: TableChromeSlots<TRow>;
    readonly classNames?: TableChromeClassNames;
  }): VNodeChild {
    return h(
      VaCard,
      { class: "adapttable-vuestic-ui-table" },
      {
        default: () =>
          h(
            VaCardContent,
            { style: { padding: 0 } },
            {
              default: () =>
                DesktopTableChrome({
                  model: props.model,
                  slots: props.controls,
                  classNames: props.classNames,
                }),
            }
          ),
      }
    );
  },
  ["model", "controls", "classNames"]
);
