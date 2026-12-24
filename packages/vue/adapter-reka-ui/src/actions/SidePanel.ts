import {
  sidePanelContent,
  sidePanelParts,
  type SidePanelPresentationProps,
} from "@adapttable/vue/adapter";
import { TabsContent, TabsList, TabsRoot, TabsTrigger } from "reka-ui";
import { h } from "vue";

import { rekaButton } from "../controls/basic";

/** Compound Tabs owns tab focus/IDs; the binding approves every selection request. */
export function rekaSidePanel(props: SidePanelPresentationProps) {
  const { view, classNames: names = {} } = props;
  const { frame, header, single } = sidePanelParts(
    props,
    "at-reka",
    rekaButton
  );
  if (!view.tabbed) return single();
  const tabs = () =>
    view.tabs.map((tab) =>
      h(
        TabsTrigger,
        {
          key: tab.key,
          value: tab.key,
          class: ["at-reka-tab", names.sidePanelTab],
          "data-adapttable-part": "side-panel-tab",
        },
        { default: () => tab.panel.label }
      )
    );
  const tabBody = (tab: (typeof view.tabs)[number]) =>
    h(
      TabsContent,
      {
        key: tab.key,
        value: tab.key,
        class: names.sidePanelBody,
        "data-adapttable-part": "side-panel-body",
      },
      {
        default: () => sidePanelContent(tab.panel),
      }
    );
  const content = () => [
    header(
      h(
        TabsList,
        {
          "aria-label": view.tablistLabel,
          class: names.sidePanelTabs,
          "data-adapttable-part": "side-panel-tabs",
        },
        { default: tabs }
      )
    ),
    ...view.tabs.map(tabBody),
  ];
  return h(
    TabsRoot,
    {
      asChild: true,
      modelValue: view.selected.key,
      dir: props.dir,
      "onUpdate:modelValue": (value: string | number) =>
        props.onSelect(String(value)),
    },
    { default: () => frame(content) }
  );
}
