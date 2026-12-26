/** The side panel around a kit's tabs, apart from the kit's button. */
import { h, type VNode, type VNodeChild } from "vue";

import type { SidePanelPresentationProps } from "./sidePanelChrome";

/** The side panel's parts a kit's tabs are placed in. @public */
export interface SidePanelParts {
  /** Draws the panel around its header and its body. */
  readonly frame: (children: () => VNodeChild[]) => VNode;
  /** Draws the header: a title or the tabs, then the close button. */
  readonly header: (title: VNodeChild) => VNode;
  /** Draws the whole panel when it holds one view and needs no tabs. */
  readonly single: () => VNode;
}

/**
 * A side panel view's content, from the function that draws it or as given.
 *
 * @public
 */
export function sidePanelContent(panel: {
  readonly content: VNodeChild | (() => VNodeChild);
}): VNodeChild {
  return typeof panel.content === "function" ? panel.content() : panel.content;
}

/**
 * The side panel's frame, header and close button, for a kit that brings its
 * own tabs.
 *
 * @param props - What the binding hands the kit's side panel.
 * @param classPrefix - Begins the class names the kit's stylesheet gives it.
 * @param button - Draws the kit's button.
 *
 * @public
 */
export function sidePanelParts(
  props: SidePanelPresentationProps,
  classPrefix: string,
  button: (
    attrs: Readonly<Record<string, unknown>>,
    content: string
  ) => VNodeChild
): SidePanelParts {
  const { view, classNames: names = {} } = props;
  const frame: SidePanelParts["frame"] = (children) =>
    h(
      "aside",
      {
        dir: props.dir,
        class: [`${classPrefix}-side-panel`, names.sidePanel],
        "data-adapttable-part": "side-panel",
        "data-side": props.side,
        onKeydown: props.onBodyKeyDown,
      },
      children()
    );
  const header: SidePanelParts["header"] = (title) =>
    h(
      "header",
      {
        class: [`${classPrefix}-side-panel-header`, names.sidePanelHeader],
        "data-adapttable-part": "side-panel-header",
      },
      [
        title,
        button(
          {
            "aria-label": view.closeLabel,
            "data-adapttable-part": "side-panel-close",
            class: names.sidePanelClose,
            onClick: props.onClose,
          },
          "×"
        ),
      ]
    );
  return {
    frame,
    header,
    single: () =>
      frame(() => [
        header(h("strong", view.selected.label)),
        h(
          "section",
          {
            "aria-label": view.bodyLabel,
            class: names.sidePanelBody,
            "data-adapttable-part": "side-panel-body",
          },
          [sidePanelContent(view.selected)]
        ),
      ]),
  };
}
