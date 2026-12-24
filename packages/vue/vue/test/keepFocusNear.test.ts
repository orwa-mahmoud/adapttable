import { resolveLabels } from "@adapttable/core/locale";
import { afterEach, describe, expect, it } from "vitest";
import { createApp, h, nextTick, shallowRef, type VNodeChild } from "vue";

import {
  BulkActionsChrome,
  type BulkActionsChromeProps,
} from "../src/actions/simpleChrome";
import { FilterChipsChrome } from "../src/filters/filterChipsChrome";
import {
  GroupingPanelChrome,
  type GroupingPanelChromeProps,
} from "../src/specialized/groupingPanel";
import { SavedViewsPanelChrome } from "../src/url/SavedViewsPanelChrome";

const cleanups: (() => void)[] = [];
afterEach(() => cleanups.splice(0).forEach((stop) => stop()));

/** A table root with a toolbar, and the surface under test after it. */
function mount(draw: () => VNodeChild): HTMLElement {
  const host = document.createElement("div");
  document.body.append(host);
  const app = createApp({
    render: () =>
      h("div", { "data-adapttable-part": "root" }, [
        h("div", { "data-adapttable-part": "toolbar" }, [
          h("button", "Columns"),
        ]),
        draw(),
      ]),
  });
  app.mount(host);
  cleanups.push(() => {
    app.unmount();
    host.remove();
  });
  return host;
}

/** Press a control the way a keyboard does: it has focus first. */
async function press(root: HTMLElement, name: string): Promise<void> {
  await nextTick();
  const control = [...root.querySelectorAll<HTMLElement>("button")].find(
    (button) => (button.ariaLabel ?? button.textContent) === name
  );
  if (!control) throw new Error(`No control named ${name}`);
  control.focus();
  control.click();
  await nextTick();
  await new Promise(requestAnimationFrame);
}
const focused = () => {
  const held = document.activeElement;
  if (held === null || held === document.body) return "nothing";
  return held.getAttribute("aria-label") ?? held.textContent;
};

describe("focus after the pressed control is gone", () => {
  it("moves along the filter chips, then to the toolbar", async () => {
    const chips = shallowRef(["Team", "Status", "City"]);
    const drop = (label: string) => {
      chips.value = chips.value.filter((chip) => chip !== label);
    };
    const labels = resolveLabels({});
    const root = mount(() =>
      FilterChipsChrome({
        chips: chips.value.map((label) => ({
          key: label,
          label,
          onRemove: () => {
            drop(label);
          },
        })),
        labels,
        onClearAll: () => {
          chips.value = [];
        },
        slots: {
          Remove: ({ attrs }) => h("button", attrs, "x"),
          Clear: ({ attrs, label }) => h("button", attrs, label),
        },
      })
    );
    await press(root, labels.removeFilter("Status"));
    expect(focused()).toBe(labels.removeFilter("City"));
    await press(root, labels.removeFilter("City"));
    expect(focused()).toBe(labels.clearAll);
    await press(root, labels.clearAll);
    expect(focused()).toBe("Columns");
  });

  it("goes to the toolbar when the selection bar clears itself", async () => {
    const count = shallowRef(2);
    const labels = resolveLabels({});
    const root = mount(() =>
      BulkActionsChrome({
        dir: "ltr",
        labels,
        model: {
          count: count.value,
          actions: [],
          pending: null,
          banner: { expandable: false },
          clear: () => {
            count.value = 0;
          },
        } as unknown as BulkActionsChromeProps["model"],
        slots: {
          Button: ({ attrs, label }) => h("button", attrs, label),
        },
      })
    );
    await press(root, labels.clearAll);
    expect(focused()).toBe("Columns");
  });

  it("moves along the views of the panel, and stays on a renamed view", async () => {
    const names = shallowRef(["First", "Second"]);
    const root = mount(() =>
      h(SavedViewsPanelChrome, {
        views: names.value.map((name) => ({ name, search: "" })),
        onApply: () => undefined,
        onRename: (from: string, to: string) => {
          names.value = names.value.map((name) => (name === from ? to : name));
        },
        onMove: () => undefined,
        onSetDefault: () => undefined,
        onRemove: (gone: string) => {
          names.value = names.value.filter((name) => name !== gone);
        },
        slots: {
          Surface: (props) =>
            h(
              "section",
              { "data-adapttable-part": props["data-adapttable-part"] },
              [props.children]
            ),
          Row: (props) =>
            h(
              "div",
              { "data-adapttable-part": props["data-adapttable-part"] },
              [
                props.isEditing
                  ? props.name
                  : h("button", { onClick: props.onApply }, [props.name]),
                ...props.controls.map((control) =>
                  h(
                    "button",
                    { disabled: !control.onPress, onClick: control.onPress },
                    `${control.key} ${props.viewName}`
                  )
                ),
              ]
            ),
          Input: (props) =>
            h("input", {
              ref: (element) => {
                props.ref?.(element as HTMLInputElement | null);
              },
              value: props.value,
              onKeydown: (event: KeyboardEvent) => {
                if (event.key === "Enter") props.onCommit();
                else if (event.key === "Escape") props.onCancel();
              },
            }),
          Empty: (props) => h("p", props.message),
        },
      })
    );
    for (const key of ["Escape", "Enter"]) {
      await press(root, "rename Second");
      expect(document.activeElement?.tagName).toBe("INPUT");
      document.activeElement?.dispatchEvent(
        new KeyboardEvent("keydown", { key, bubbles: true })
      );
      await nextTick();
      await new Promise(requestAnimationFrame);
      expect(focused()).toBe("Second");
    }
    await press(root, "remove First");
    expect(
      document.activeElement?.closest('[data-adapttable-part="saved-view-row"]')
        ?.textContent
    ).toContain("remove Second");
    await press(root, "remove Second");
    expect(focused()).toBe("Columns");
  });

  it("moves along the grouping chips, then to the column picker", async () => {
    const groupBy = shallowRef(["team", "city"]);
    const control = () => h("i");
    const labels = resolveLabels({});
    const root = mount(() =>
      GroupingPanelChrome({
        labels,
        columns: [{ key: "team" }, { key: "city" }],
        state: {
          groupBy: groupBy.value,
          drag: undefined,
          aggregations: { items: [], candidates: [] },
          dropProps: () => ({}),
          chipDragProps: () => ({}),
          chipKeyboardProps: () => ({}),
          remove: (gone: string) => {
            groupBy.value = groupBy.value.filter((key) => key !== gone);
          },
        },
        slots: {
          Surface: (props: { children: VNodeChild }) =>
            h("section", { "data-adapttable-part": "grouping-panel" }, [
              props.children,
            ]),
          DropZone: control,
          RemoveZone: control,
          AggregationItem: control,
          AggregationRemove: control,
          AggregationPicker: control,
          AggregationRestore: control,
          Select: (props: { label: string }) =>
            h("select", { "aria-label": props.label }),
          Chip: (props: { removeLabel: string; onRemove: () => void }) =>
            h("button", { onClick: props.onRemove }, props.removeLabel),
        },
      } as unknown as GroupingPanelChromeProps<unknown>)
    );
    await press(root, labels.removeGroupingColumn("team"));
    expect(focused()).toBe(labels.removeGroupingColumn("city"));
    await press(root, labels.removeGroupingColumn("city"));
    expect(focused()).toBe(labels.addGroupingColumn);
  });
});
