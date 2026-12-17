import type { SidePanelPresentationProps } from "@adapttable/vue/adapter";
import { TabContent, TabList, TabsRoot, TabTrigger } from "@ark-ui/vue";
import { h } from "vue";

import { arkButton } from "../controls/basic";
import { arkDirection } from "../controls/direction";

/** Compound Tabs owns tab focus/IDs; the binding approves every selection request. */
export function arkSidePanel(props: SidePanelPresentationProps) {
  const { view, classNames: names = {} } = props;
  const close = () =>
    arkButton(
      {
        "aria-label": view.closeLabel,
        "data-adapttable-part": "side-panel-close",
        class: names.sidePanelClose,
        onClick: props.onClose,
      },
      "×"
    );
  const body = () =>
    typeof view.selected.content === "function"
      ? view.selected.content()
      : view.selected.content;
  const frame = (children: () => ReturnType<typeof h>[]) =>
    h(
      "aside",
      {
        dir: props.dir,
        class: ["adapttable-ark-ui-side-panel", names.sidePanel],
        "data-adapttable-part": "side-panel",
        "data-side": props.side,
        onKeydown: props.onBodyKeyDown,
      },
      children()
    );
  if (!view.tabbed)
    return frame(() => [
      h(
        "header",
        {
          class: ["adapttable-ark-ui-side-panel-header", names.sidePanelHeader],
          "data-adapttable-part": "side-panel-header",
        },
        [h("strong", view.selected.label), close()]
      ),
      h(
        "section",
        {
          "aria-label": view.bodyLabel,
          class: names.sidePanelBody,
          "data-adapttable-part": "side-panel-body",
        },
        [body()]
      ),
    ]);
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
        default: () =>
          typeof tab.panel.content === "function"
            ? tab.panel.content()
            : tab.panel.content,
      }
    );
  const content = () => [
    h(
      "header",
      {
        class: ["adapttable-ark-ui-side-panel-header", names.sidePanelHeader],
        "data-adapttable-part": "side-panel-header",
      },
      [
        h(
          TabList,
          {
            "aria-label": view.tablistLabel,
            class: names.sidePanelTabs,
            "data-adapttable-part": "side-panel-tabs",
          },
          { default: tabs }
        ),
        close(),
      ]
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
