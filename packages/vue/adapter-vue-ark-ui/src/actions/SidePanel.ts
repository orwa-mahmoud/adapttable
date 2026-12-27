import {
  sidePanelContent,
  sidePanelParts,
  type SidePanelPresentationProps,
} from "@adapttable/vue/adapter";
import { TabContent, TabList, TabsRoot, TabTrigger } from "@ark-ui/vue";
import { h } from "vue";

import { arkButton } from "../controls/basic";
import { arkDirection } from "../controls/direction";

/** Compound Tabs owns tab focus/IDs; the binding approves every selection request. */
export function arkSidePanel(props: SidePanelPresentationProps) {
  const { view, classNames: names = {} } = props;
  const { frame, header, single } = sidePanelParts(
    props,
    "adapttable-ark-ui",
    arkButton
  );
  if (!view.tabbed) return single();
  const tabs = () =>
    view.tabs.map((tab) =>
      h(
        TabTrigger,
        {
          key: tab.key,
          value: tab.key,
          class: ["adapttable-ark-ui-tab", names.sidePanelTab],
          "data-adapttable-part": "side-panel-tab",
        },
        { default: () => tab.panel.label }
      )
    );
  const tabBody = (tab: (typeof view.tabs)[number]) =>
    h(
      TabContent,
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
        TabList,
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
  // Ark Tabs read arrow-key direction from the locale around them.
  return arkDirection(props.dir, () =>
    h(
      TabsRoot,
      {
        asChild: true,
        modelValue: view.selected.key,
        "onUpdate:modelValue": (value: string) => props.onSelect(value),
      },
      { default: () => frame(content) }
    )
  );
}
