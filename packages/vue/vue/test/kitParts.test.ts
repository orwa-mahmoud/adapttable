import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createApp,
  defineComponent,
  h,
  nextTick,
  type Ref,
  ref,
  shallowRef,
  type VNodeChild,
} from "vue";

import {
  createMenuNavigation,
  elementRef,
  exportMessages,
  groupingAggregationItem,
  groupingRemoveZone,
  type ManagedOverlayPanelProps,
  type ManagedPanel,
  pivotSlots,
  shortcutsKeydown,
  skeletonLoading,
  useCellEditorHost,
  useInheritedDirection,
  useManagedPanel,
} from "../src/adapter";

const cleanup: (() => void)[] = [];
afterEach(() => {
  for (const stop of cleanup.splice(0)) stop();
  document.body.replaceChildren();
});

function mount(setup: () => () => VNodeChild): HTMLElement {
  const host = document.createElement("div");
  document.body.append(host);
  const app = createApp(defineComponent({ setup }));
  app.mount(host);
  cleanup.push(() => app.unmount());
  return host;
}

function press(target: Element, key: string, init: KeyboardEventInit = {}) {
  const event = new KeyboardEvent("keydown", {
    key,
    bubbles: true,
    cancelable: true,
    ...init,
  });
  target.dispatchEvent(event);
  return event;
}

async function settle() {
  await nextTick();
  await nextTick();
}

describe("what a kit's popover panel shares", () => {
  function panel(dir?: "ltr" | "rtl") {
    const anchor = document.createElement("button");
    anchor.style.direction = "rtl";
    document.body.append(anchor);
    const open: Ref<boolean> = ref(true);
    const closed = vi.fn((reason?: string) => {
      open.value = reason === undefined;
    });
    let managed: ManagedPanel | undefined;
    const host = mount(() => {
      const control = (): ManagedOverlayPanelProps => ({
        attrs: { dir },
        content: null,
        anchor,
        open: open.value,
        isCurrent: () => true,
        onClose: closed,
      });
      const own = useManagedPanel(control, { focusSelector: () => "input" });
      managed = own;
      return () =>
        open.value
          ? h("section", { ref: own.setPanel, onKeydown: own.keydown }, [
              h("input"),
            ])
          : null;
    });
    if (!managed) throw new Error("The panel was not set up");
    return { anchor, closed, host, managed };
  }

  it("reads the way its anchor reads unless it is given a direction", () => {
    const inherited = panel().managed;
    expect(inherited.dir()).toBeUndefined();
    inherited.readDirection();
    expect(inherited.dir()).toBe("rtl");
    const given = panel("ltr").managed;
    given.readDirection();
    expect(given.dir()).toBe("ltr");
  });

  it("takes focus from its anchor and leaves it where the reader put it", () => {
    const { anchor, host, managed } = panel();
    anchor.focus();
    managed.focus();
    expect(document.activeElement).toBe(host.querySelector("input"));
    const elsewhere = document.createElement("button");
    document.body.append(elsewhere);
    elsewhere.focus();
    managed.focus();
    expect(document.activeElement).toBe(elsewhere);
  });

  it("closes on Escape and hands focus back, but not on one an input method owns", async () => {
    const { anchor, closed, host } = panel();
    const input = host.querySelector("input");
    if (!input) throw new Error("Missing the panel's field");
    input.focus();
    press(input, "Escape", { isComposing: true });
    expect(closed).not.toHaveBeenCalled();
    press(input, "Escape");
    expect(closed).toHaveBeenCalledExactlyOnceWith("escape");
    await settle();
    expect(document.activeElement).toBe(anchor);
  });

  it("closes on Escape while its anchor still has the keyboard", async () => {
    const { anchor, closed } = panel();
    await settle();
    press(anchor, "Escape");
    expect(closed).toHaveBeenCalledExactlyOnceWith("escape");
  });
});

describe("what a kit's cell editor shares", () => {
  function editor() {
    const onBlur = vi.fn();
    const onKeyDown = vi.fn();
    const attrs = shallowRef<Record<string, unknown>>({ "aria-invalid": true });
    let popup: Ref<boolean> | undefined;
    const host = mount(() => {
      const props = {
        get attrs() {
          return attrs.value;
        },
        editorRef: vi.fn(),
        label: "Name",
        onBlur,
        onChange: vi.fn(),
        onKeyDown,
      } as unknown as Parameters<typeof useCellEditorHost>[0];
      const own = useCellEditorHost(props);
      popup = own.popup;
      return () =>
        h("div", { ...own.hostAttrs }, [
          h("input", { ref: elementRef<HTMLInputElement>(own.fieldRef()) }),
          h("button", "Clear"),
        ]);
    });
    const input = host.querySelector("input");
    if (!input || !popup) throw new Error("Missing the editor");
    return { attrs, host, input, onBlur, onKeyDown, popup };
  }

  it("carries the edit's validation state on the field", async () => {
    const { attrs, input } = editor();
    await settle();
    expect(input.getAttribute("aria-invalid")).toBe("true");
    attrs.value = {};
    input.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    expect(input.hasAttribute("aria-invalid")).toBe(false);
  });

  it("commits when focus leaves, unless its own popup is open", async () => {
    const { input, onBlur, popup } = editor();
    input.dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
    await settle();
    expect(onBlur).toHaveBeenCalledTimes(1);
    popup.value = true;
    input.dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
    await settle();
    expect(onBlur).toHaveBeenCalledTimes(1);
  });

  it("stays open while focus moves to a control of its own", async () => {
    const { host, input, onBlur } = editor();
    const clear = host.querySelector("button");
    if (!clear) throw new Error("Missing the editor's button");
    const leave = (relatedTarget: Element | null) =>
      input.dispatchEvent(
        new FocusEvent("focusout", { bubbles: true, relatedTarget })
      );
    leave(clear);
    await settle();
    expect(onBlur).not.toHaveBeenCalled();
    leave(document.body);
    await settle();
    expect(onBlur).toHaveBeenCalledTimes(1);
  });

  it("keeps the keys of its own popup from the edit", () => {
    const { input, onKeyDown, popup } = editor();
    press(input, "Enter");
    expect(onKeyDown).toHaveBeenCalledTimes(1);
    popup.value = true;
    press(input, "Enter");
    expect(onKeyDown).toHaveBeenCalledTimes(1);
  });
});

describe("what kits draw around their own controls", () => {
  it("adds, moves and removes pivot fields through the kit's controls", () => {
    const add = vi.fn();
    const up = vi.fn();
    const choices: ((value: string) => void)[] = [];
    const slots = pivotSlots(
      (attrs, label) => h("button", attrs, label),
      (control) => {
        choices.push(control.onChange);
        return h("select", { "aria-label": control.label });
      },
      "kit-pivot"
    );
    const host = mount(
      () => () =>
        slots.Surface({
          children: [
            slots.Add({
              label: "Add row",
              options: [{ key: "team", label: "Team" }],
              onAdd: add,
            }),
            slots.Field({
              label: "Team",
              onMoveUp: up,
              onMoveDown: undefined,
              onRemove: vi.fn(),
              moveUpLabel: "Up",
              moveDownLabel: "Down",
              removeLabel: "Remove",
            } as unknown as Parameters<typeof slots.Field>[0]),
          ],
        } as unknown as Parameters<typeof slots.Surface>[0])
    );
    expect(host.querySelector(".kit-pivot")).not.toBeNull();
    choices[0]?.("");
    choices[0]?.("team");
    expect(add).toHaveBeenCalledExactlyOnceWith("team");
    const button = (name: string) =>
      host.querySelector<HTMLButtonElement>(`[aria-label="${name}: Team"]`);
    button("Up")?.click();
    expect(up).toHaveBeenCalledTimes(1);
    expect(button("Down")?.disabled).toBe(true);
  });

  it("says an export's error as an alert", () => {
    const host = mount(
      () => () =>
        exportMessages({ message: "Done", error: "Full disk" }, "line")
    );
    expect(host.querySelectorAll("p.line")).toHaveLength(2);
    expect(host.querySelector('[role="alert"]')?.textContent).toBe("Full disk");
  });

  it("walks a shortcuts menu, skips what is disabled and closes on Escape", () => {
    const close = vi.fn();
    const under = vi.fn();
    const navigation = createMenuNavigation();
    const host = mount(
      () => () =>
        h("div", { onKeydown: under }, [
          h(
            "div",
            {
              onKeydown: (event: KeyboardEvent) =>
                shortcutsKeydown(event, navigation, close),
            },
            ["One", "Two", "Three"].map((label) =>
              h(
                "button",
                { role: "menuitem", disabled: label === "Two" },
                label
              )
            )
          ),
        ])
    );
    const [first, , third] = host.querySelectorAll("button");
    if (!first || !third) throw new Error("Missing the menu's items");
    first.focus();
    press(first, "ArrowDown");
    expect(document.activeElement).toBe(third);
    press(third, "Escape");
    expect(close).toHaveBeenCalledExactlyOnceWith(true);
    expect(under).not.toHaveBeenCalled();
  });

  it("marks an active remove zone and says a column is read only", () => {
    const names = () => ({ groupingRemoveZone: "host-zone" });
    const zone = groupingRemoveZone(names);
    const item = groupingAggregationItem(names);
    const host = mount(() => () => [
      zone({ label: "Drop", active: true } as unknown as Parameters<
        typeof zone
      >[0]),
      item({
        label: "Amount",
        readOnly: true,
        readOnlyLabel: "Read only",
      } as unknown as Parameters<typeof item>[0]),
    ]);
    expect(host.querySelector(".host-zone")?.hasAttribute("data-active")).toBe(
      true
    );
    expect(host.textContent).toContain("Read only");
  });

  it("draws as many placeholder rows, or cards, as it is asked for", () => {
    const draw = (mobile: boolean, rows: number) =>
      mount(
        () => () =>
          skeletonLoading(
            { rows, columns: 3, mobile, classNames: {} },
            "kit-skeleton",
            "kit-line"
          )
      );
    expect(draw(false, 2).querySelectorAll("tbody tr")).toHaveLength(2);
    expect(
      draw(true, 2).querySelectorAll('[data-adapttable-part="loading-card"]')
    ).toHaveLength(2);
    expect(draw(false, Number.NaN).querySelectorAll("tbody tr")).toHaveLength(
      0
    );
  });

  it("gives a popup its trigger's direction once it is read", () => {
    const trigger = document.createElement("button");
    trigger.style.direction = "rtl";
    document.body.append(trigger);
    const [inherited, read] = useInheritedDirection(
      () => trigger,
      () => undefined
    );
    expect(inherited.value).toBeUndefined();
    read();
    expect(inherited.value).toBe("rtl");
    const [given, readGiven] = useInheritedDirection(
      () => trigger,
      () => "ltr"
    );
    readGiven();
    expect(given.value).toBe("ltr");
  });
});
