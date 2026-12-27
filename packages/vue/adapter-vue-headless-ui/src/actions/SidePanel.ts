import {
  sidePanelContent,
  sidePanelParts,
  type SidePanelPresentationProps,
} from "@adapttable/vue/adapter";
import { Tab, TabGroup, TabList, TabPanel, TabPanels } from "@headlessui/vue";
import { h } from "vue";

import { headlessButton } from "../controls/basic";

/** Headless UI Tabs own tab focus and IDs; the binding approves every selection request. */
export function headlessSidePanel(props: SidePanelPresentationProps) {
  const { view, classNames: names = {} } = props;
  const { frame, header, single } = sidePanelParts(
    props,
    "at-headless",
    headlessButton
  );
  if (!view.tabbed) return single();
  const tabs = () =>
    view.tabs.map((tab) =>
      h(
        Tab,
        {
          key: tab.key,
          class: ["at-headless-tab", names.sidePanelTab],
          "data-adapttable-part": "side-panel-tab",
        },
        { default: () => tab.panel.label }
      )
    );
  const tabBody = (tab: (typeof view.tabs)[number]) =>
    h(
      TabPanel,
      {
        key: tab.key,
        class: names.sidePanelBody,
        "data-adapttable-part": "side-panel-body",
      },
      {
        default: () => sidePanelContent(tab.panel),
      }
    );
  // Headless UI's tabs read their arrows left to right in every language.
  const mirrored = (event: KeyboardEvent): void => {
    const list = event.currentTarget;
    if (props.dir !== "rtl" || !(list instanceof HTMLElement)) return;
    const step = { ArrowLeft: 1, ArrowRight: -1 }[event.key];
    if (step === undefined) return;
    const { length } = view.tabs;
    const at = (view.selectedIndex + step + length) % length;
    const next = view.tabs[at];
    if (!next) return;
    event.preventDefault();
    event.stopPropagation();
    props.onSelect(next.key);
    list.querySelectorAll<HTMLElement>('[role="tab"]')[at]?.focus();
  };
  const content = () => [
    header(
      h(
        TabList,
        {
          "aria-label": view.tablistLabel,
          class: names.sidePanelTabs,
          "data-adapttable-part": "side-panel-tabs",
          onKeydownCapture: mirrored,
        },
        { default: tabs }
      )
    ),
    h(TabPanels, { as: "template" }, { default: () => view.tabs.map(tabBody) }),
  ];
  return h(
    TabGroup,
    {
      as: "template",
      selectedIndex: view.tabs.findIndex(
        (tab) => tab.key === view.selected.key
      ),
      onChange: (index: number) => {
        const tab = view.tabs[index];
        if (tab) props.onSelect(tab.key);
      },
    },
    { default: () => frame(content) }
  );
}
