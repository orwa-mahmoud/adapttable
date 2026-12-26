/**
 * A kit of plain elements, made with the builders the kits share: what its
 * reader sees and does.
 */
import { resolveLabels } from "@adapttable/core/locale";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createApp,
  defineComponent,
  h,
  nextTick,
  shallowRef,
  type VNodeChild,
} from "vue";

import { createKitCommandPalette } from "../src/actions/kitCommandPalette";
import { type Attrs, elementRef } from "../src/attrs";
import { provideDataTableClassNames } from "../src/classNamesContext";
import { filterFieldset } from "../src/filters/filterFieldset";
import {
  rowActionAttrs,
  rowActionMenuContent,
} from "../src/rows/rowActionAttrs";
import {
  rowActionsControlKey,
  rowActionsDraw,
} from "../src/rows/rowActionsControl";
import { createKitSavedViewsPanel } from "../src/url/kitSavedViewsPanel";
import { savedViewsPanelSlots } from "../src/url/savedViewsPanelSlots";

interface Row {
  readonly id: string;
  readonly name: string;
}
const labels = resolveLabels(undefined);
const part = (name: string) => `[data-adapttable-part="${name}"]`;
const cleanup: (() => void)[] = [];
afterEach(() => {
  for (const stop of cleanup.splice(0)) stop();
  document.body.replaceChildren();
});
function mount(setup: () => () => VNodeChild): HTMLElement {
  const host = document.createElement("div");
  document.body.append(host);
  const app = createApp(
    defineComponent({
      setup() {
        provideDataTableClassNames(() => ({}));
        return setup();
      },
    })
  );
  app.mount(host);
  cleanup.push(() => app.unmount());
  return host;
}
const settle = async () => {
  await nextTick();
  await nextTick();
};
function find<T extends Element = HTMLElement>(
  host: ParentNode,
  selector: string
): T {
  const found = host.querySelector<T>(selector);
  if (!found) throw new Error(`Missing ${selector}`);
  return found;
}
function type(field: HTMLInputElement, value: string) {
  field.value = value;
  field.dispatchEvent(new Event("input", { bubbles: true }));
}
const button = (attrs: Attrs, content: VNodeChild) =>
  h("button", attrs, [content]);
const input = (attrs: Attrs, value: string, onChange: (to: string) => void) =>
  h("input", {
    ...attrs,
    value,
    onInput: (event: Event) => {
      if (event.target instanceof HTMLInputElement)
        onChange(event.target.value);
    },
  });

describe("a filter of several controls in a kit", () => {
  it("is named by its label", () => {
    const host = mount(
      () => () => filterFieldset("Team", {}, h("input", { type: "checkbox" }))
    );
    const group = find<HTMLFieldSetElement>(host, "fieldset");
    expect(find(group, "legend").textContent).toBe("Team");
    expect(group.querySelector("input")).not.toBeNull();
  });
});

describe("the saved views panel of a kit", () => {
  const Panel = createKitSavedViewsPanel((names) =>
    savedViewsPanelSlots(names, {
      surface: (attrs, children) => h("section", attrs, children()),
      button: ({ key, text, attrs, children }) =>
        h("button", { key, title: text, ...attrs }, children),
      badge: ({ part: name, label }) =>
        h("span", { "data-adapttable-part": name }, label),
      input: ({ attrs, value, onChange, ref }) =>
        input({ ...attrs, ref: elementRef(ref) }, value, onChange),
    })
  );
  async function panel() {
    const told = {
      onApply: vi.fn(),
      onRename: vi.fn(),
      onMove: vi.fn(),
      onSetDefault: vi.fn(),
      onRemove: vi.fn(),
    };
    const host = mount(
      () => () =>
        h(Panel, {
          ...told,
          views: [
            { name: "Mine", search: "", isDefault: true },
            { name: "Theirs", search: "", readOnly: true },
          ],
          className: "own",
          classNames: { viewsPanel: "host-panel" },
          footer: "Kept in this browser",
        })
    );
    await settle();
    const [mine, theirs] = host.querySelectorAll<HTMLElement>(
      part("saved-view-row")
    );
    return { host, told, mine: mine!, theirs: theirs! };
  }

  it("applies and renames a view", async () => {
    const { host, told, mine } = await panel();
    expect(find(host, "section").className).toBe("own host-panel");
    expect(find(host, part("saved-views-footer")).textContent).toBe(
      "Kept in this browser"
    );
    find<HTMLButtonElement>(
      mine,
      `button[title="${labels.applyView}"]`
    ).click();
    expect(told.onApply).toHaveBeenCalledExactlyOnceWith("Mine");
    find<HTMLButtonElement>(
      mine,
      `button[aria-label^="${labels.renameView}"]`
    ).click();
    await settle();
    const field = find<HTMLInputElement>(host, "input");
    expect(document.activeElement).toBe(field);
    type(field, "Ours");
    await settle();
    field.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Enter", bubbles: true })
    );
    expect(told.onRename).toHaveBeenCalledExactlyOnceWith("Mine", "Ours");
  });

  it("marks the default view, and one that is not the reader's to change", async () => {
    const { mine, theirs } = await panel();
    expect(mine.querySelector(part("saved-view-default"))).not.toBeNull();
    expect(mine.querySelector(part("saved-view-readonly"))).toBeNull();
    expect(theirs.querySelector(part("saved-view-readonly"))).not.toBeNull();
    const controls = theirs.querySelectorAll<HTMLButtonElement>(
      `${part("saved-view-controls")} button`
    );
    expect(controls.length).toBeGreaterThan(0);
    expect([...controls].every((control) => control.disabled)).toBe(true);
  });
});

describe("the command palette of a kit", () => {
  it("opens from its button and runs the command that is pressed", async () => {
    const Palette = createKitCommandPalette("PlainPalette", {
      useSlots: (props) => ({
        Surface: ({ children }) =>
          h("div", { role: "dialog", dir: props.dir }, [children]),
        Input: ({ inputProps: { value, onChange, ref, ...attrs } }) =>
          input({ ...attrs, ref: elementRef(ref) }, value, onChange),
        Item: ({ command, itemProps }) =>
          h("div", { ...itemProps }, command.label),
        Empty: ({ message }) => h("p", message),
      }),
      button,
    });
    const open = shallowRef(false);
    const run = vi.fn();
    const host = mount(
      () => () =>
        h(Palette, {
          labels,
          dir: "ltr",
          model: {
            open: open.value,
            button: true,
            commands: [{ key: "print", label: "Print", onSelect: run }],
            show: () => {
              open.value = true;
            },
            close: () => {
              open.value = false;
            },
          },
        })
    );
    const trigger = find<HTMLButtonElement>(host, "button");
    expect(trigger.type).toBe("button");
    expect(trigger.textContent).toBe(labels.commandPalette);
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    trigger.click();
    await settle();
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    find(host, '[role="option"]').click();
    await settle();
    expect(run).toHaveBeenCalledOnce();
    expect(host.querySelector('[role="dialog"]')).toBeNull();
  });
});

describe("a row action's control", () => {
  it("is drawn by the kit's component where the table asks for it", () => {
    const Part = defineComponent(
      (props: { readonly label: string }) => () => h("em", props.label),
      { inheritAttrs: false, props: ["label"] }
    );
    const fill = rowActionsDraw(Part);
    expect(fill.slot.id).toBe(rowActionsControlKey().id);
    const host = mount(() => () => fill.render({ label: "drawn" } as never));
    expect(find(host, "em").textContent).toBe("drawn");
  });

  const action = (icon?: string) => ({
    key: "open",
    label: "Open",
    attrs: { "data-kind": "open", onClick: vi.fn() },
    action: { key: "open", label: "Open", icon, onClick: vi.fn() },
  });

  it("runs the action, and not what a press on the row does", () => {
    const control = action();
    const row = vi.fn();
    const host = mount(
      () => () =>
        h("div", { onClick: row }, [
          button(rowActionAttrs<Row>(control, "own"), "Open"),
        ])
    );
    const drawn = find<HTMLButtonElement>(host, "button.own");
    drawn.click();
    expect(control.attrs.onClick).toHaveBeenCalledOnce();
    expect(row).not.toHaveBeenCalled();
  });

  it("shows an icon beside its label in a menu, and hides it from a screen reader", () => {
    const host = mount(() => () => [
      h("p", rowActionMenuContent<Row>(action(), "with-icon")),
      h("p", rowActionMenuContent<Row>(action("★"), "with-icon")),
    ]);
    const [plain, iconed] = host.querySelectorAll("p");
    expect(plain?.textContent).toBe("Open");
    expect(plain?.querySelector(".with-icon")).toBeNull();
    expect(iconed?.textContent).toBe("★Open");
    expect(iconed?.querySelector('[aria-hidden="true"]')?.textContent).toBe(
      "★"
    );
  });
});
