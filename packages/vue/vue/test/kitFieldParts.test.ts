/**
 * What the kits' fields and buttons share when a library draws them: the
 * value the table holds, the names a screen reader hears, and the parts a
 * host styles.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { h, shallowReactive, shallowRef } from "vue";

import {
  anchoredPanelStyle,
  approvalKitControls,
  assistantExampleIds,
  assistantKitControls,
  cellEditorFields,
  eventHandlers,
  filterPanelButtonClass,
  filterPanelTrigger,
  filterTreeControls,
  filterTreeDisclosure,
  firstTabbable,
  focusControlRef,
  headerFilterTrigger,
  savedViewNameKeys,
  sidePanelParts,
  useChoiceEditor,
  useControlledCheckbox,
  useControlRoot,
  useDensityRadios,
} from "../src/adapter";
import {
  clearPage,
  find,
  mountPart,
  OpenModel,
  press,
  settle,
} from "./nativeParts";

afterEach(clearPage);

type Writable<T> = { -readonly [K in keyof T]: T[K] };

const part = (name: string) => find(`[data-adapttable-part="${name}"]`);

describe("a library checkbox the table holds", () => {
  async function checkbox(
    change: (checked: boolean) => void = () => undefined
  ) {
    const inputRef = vi.fn<(element: HTMLInputElement | null) => void>();
    const state = shallowReactive({
      checked: false,
      indeterminate: false,
      disabled: false,
      readonly: false,
      inputRef,
    });
    const page = await mountPart(() => {
      const input = shallowRef<HTMLInputElement | null>(null);
      const control = useControlledCheckbox(input, () => state, change);
      return () =>
        h("input", {
          ref: (element) => {
            input.value = element instanceof HTMLInputElement ? element : null;
          },
          type: "checkbox",
          onChange: (event: Event) =>
            control.requestChange((event.target as HTMLInputElement).checked),
        });
    });
    return { ...page, box: find<HTMLInputElement>("input"), inputRef, state };
  }

  it("goes back to the table's value when the table turns a tick down", async () => {
    const change = vi.fn();
    const { box } = await checkbox(change);
    box.click();
    expect(change).toHaveBeenCalledExactlyOnceWith(true);
    // The browser has ticked it already.
    expect(box.checked).toBe(true);
    await settle();
    expect(box.checked).toBe(false);
  });

  it("keeps a tick the table takes, and shows a mixed state again after one", async () => {
    const accepted = await checkbox((checked) => {
      accepted.state.checked = checked;
    });
    accepted.box.click();
    await settle();
    expect(accepted.box.checked).toBe(true);

    accepted.state.indeterminate = true;
    accepted.box.click();
    await settle();
    expect(accepted.box.indeterminate).toBe(true);
  });

  it("asks for nothing while it is disabled or its table is put away", async () => {
    const change = vi.fn();
    const { box, inputRef, shown, state } = await checkbox(change);
    expect(inputRef).toHaveBeenLastCalledWith(box);
    state.disabled = true;
    box.click();
    state.disabled = false;
    shown.value = false;
    await settle();
    box.dispatchEvent(new Event("change"));
    expect(change).not.toHaveBeenCalled();
  });
});

describe("a library's density radios", () => {
  async function radios(accept: boolean) {
    const onChange = vi.fn((value: "compact" | "comfortable") => {
      if (accept) control.value = value;
    });
    const control = shallowReactive<
      Writable<ReturnType<Parameters<typeof useDensityRadios>[1]>>
    >({ attrs: {}, value: "comfortable", options: [], onChange });
    let own: ReturnType<typeof useDensityRadios> | undefined;
    await mountPart(() => {
      const held = useDensityRadios("Native", () => control);
      const { change, radioRef } = held;
      own = held;
      return () =>
        (["comfortable", "compact"] as const).map((value) =>
          h("label", { ref: (label) => radioRef(value, label) }, [
            h("input", {
              id: value,
              name: "density",
              type: "radio",
              onChange: () => change(value),
            }),
          ])
        );
    });
    if (!own) throw new Error("The radios were not set up");
    const checked = () =>
      ["comfortable", "compact"].filter(
        (id) => find<HTMLInputElement>(`#${id}`).checked
      );
    return { checked, onChange, own };
  }

  it("shows the density the table holds, before and after a refused choice", async () => {
    const { checked, onChange } = await radios(false);
    expect(checked()).toEqual(["comfortable"]);
    find("#compact").click();
    expect(onChange).toHaveBeenCalledExactlyOnceWith("compact");
    await settle();
    expect(checked()).toEqual(["comfortable"]);
  });

  it("follows a choice the table takes, and passes on nothing else", async () => {
    const { checked, onChange, own } = await radios(true);
    find("#compact").click();
    await settle();
    expect(checked()).toEqual(["compact"]);
    own.change("roomy");
    expect(onChange).toHaveBeenCalledOnce();
  });

  it("names the kit whose radio has no input of its own", async () => {
    const { own } = await radios(false);
    expect(() =>
      own.radioRef("compact", document.createElement("div"))
    ).toThrow("Native radio button must own a native input through its label");
  });
});

describe("what a cell editor hands a library's fields", () => {
  function fields(draft: string, editor: unknown = "text") {
    const onChange = vi.fn();
    const popup = shallowRef(false);
    const props = {
      attrs: { "aria-invalid": true },
      className: "mine",
      controller: {
        draft,
        editor,
        selectOptions: [{ value: "core", label: "Core" }],
      },
      label: "Edit cell",
      onChange,
    } as unknown as Parameters<typeof cellEditorFields>[0];
    return {
      made: cellEditorFields(props, vi.fn(), "select-ref", popup),
      onChange,
      popup,
    };
  }

  it("names each field, carries its validation state and takes the host's class", () => {
    const { made } = fields("core");
    for (const field of [
      made.checkbox(),
      made.input(),
      made.multiSelect(),
      made.select(),
    ])
      expect(field).toMatchObject({
        "aria-invalid": true,
        "aria-label": "Edit cell",
        class: "mine",
      });
  });

  it("turns a tick, a choice and several choices into the draft the edit holds", () => {
    const tick = fields("true");
    expect(tick.made.checkbox().checked).toBe(true);
    tick.made.checkbox().onChange(false);
    expect(tick.onChange).toHaveBeenCalledExactlyOnceWith("false");

    const one = fields("core");
    expect(one.made.select().value).toBe("core");
    one.made.select().onChange("web");
    expect(one.onChange).toHaveBeenCalledExactlyOnceWith("web");

    const several = fields("");
    expect(several.made.multiSelect().value).toEqual([]);
    several.made.multiSelect().onChange(["core", "web"]);
    const [draft] = several.onChange.mock.calls[0] as [string];
    expect(fields(draft).made.multiSelect().value).toEqual(["core", "web"]);
  });

  it("types by the column, and tells the edit when a list is open", () => {
    expect(fields("3", "number").made.input()).toMatchObject({
      type: "number",
      value: "3",
    });
    const { made, popup } = fields("core");
    made.select().onVisibleChange(true);
    expect(popup.value).toBe(true);
    made.select().onVisibleChange(false);
    expect(popup.value).toBe(false);
  });

  it("stays in the edit while the reader is in the popup or the list", () => {
    const onBlur = vi.fn();
    const onChange = vi.fn();
    const editor = useChoiceEditor(() => ({ onBlur, onChange }));
    editor.onOpenChange(true);
    editor.onChoiceBlur();
    expect(onBlur).not.toHaveBeenCalled();
    editor.onOpenChange(false);
    editor.onChoiceBlur();
    expect(onBlur).toHaveBeenCalledTimes(1);

    document.body.innerHTML = `<div><button id="a"></button><button id="b"></button></div><button id="c"></button>`;
    const list = find("div");
    list.addEventListener("focusout", editor.onListBlur);
    const leave = (to: HTMLElement) => {
      find("#a").dispatchEvent(
        new FocusEvent("focusout", { bubbles: true, relatedTarget: to })
      );
    };
    leave(find("#b"));
    expect(onBlur).toHaveBeenCalledTimes(1);
    leave(find("#c"));
    expect(onBlur).toHaveBeenCalledTimes(2);

    editor.onListChange("core");
    expect(onChange).not.toHaveBeenCalled();
    editor.onListChange(["core", 3, "web"]);
    expect(
      fields(onChange.mock.calls[0]![0] as string).made.multiSelect().value
    ).toEqual(["core", "web"]);
  });
});

describe("the buttons that open a filter", () => {
  const control = (count: number) => ({
    attrs: { "aria-expanded": false },
    count,
    label: "Filters",
    onClick: vi.fn(),
    onPointerDown: vi.fn(),
    triggerRef: vi.fn<(element: HTMLElement | null) => void>(),
  });

  it("says how many filters are set, and nothing when none is", async () => {
    const names = { filtersButton: "mine", filtersCount: "badge" };
    const set = control(2);
    const { host, unmount } = await mountPart(
      () => () =>
        filterPanelTrigger(set, names, (attrs, content) =>
          h("button", { ...attrs }, [content])
        )
    );
    const button = find("button", host);
    expect(button.className).toBe("mine");
    expect(button.textContent).toBe("Filters2");
    expect(part("filters-count").className).toBe("badge");
    expect(set.triggerRef).toHaveBeenLastCalledWith(button, expect.anything());
    button.dispatchEvent(new Event("pointerdown"));
    button.click();
    expect(set.onPointerDown).toHaveBeenCalledOnce();
    expect(set.onClick).toHaveBeenCalledOnce();
    unmount();

    await mountPart(
      () => () =>
        filterPanelTrigger(control(0), names, (attrs, content) =>
          h("button", { ...attrs }, [content])
        )
    );
    expect(find("button").textContent).toBe("Filters");
  });

  it("gives each of the panel's buttons the class the host set for it", () => {
    const names = {
      filtersClear: "clear",
      filtersClose: "close",
      filtersDone: "done",
    };
    expect(
      ["filters-clear", "filters-close", "filters-done"].map((name) =>
        filterPanelButtonClass(name, names)
      )
    ).toEqual(["clear", "close", "done"]);
  });

  it("marks a header whose column is filtered", async () => {
    const draw = async (count: number) => {
      const { host } = await mountPart(
        () => () =>
          headerFilterTrigger(
            control(count),
            { filterHeaderTrigger: "funnel" },
            (attrs, content) => h("button", { ...attrs }, [content])
          )
      );
      return find("button", host);
    };
    const filtered = await draw(1);
    expect(filtered.getAttribute("aria-label")).toBe("Filters");
    expect(filtered.className).toBe("funnel");
    expect(filtered.dataset.active).toBe("");
    expect((await draw(0)).dataset.active).toBeUndefined();
  });
});

describe("the advanced filter over a library's fields", () => {
  const controls = filterTreeControls({
    label: "label",
    button: (attrs, label) => h("button", { ...attrs }, label),
    input: ({ attrs, onChange, type, value }) =>
      h("input", {
        ...attrs,
        type,
        value,
        onInput: (event: Event) =>
          onChange((event.target as HTMLInputElement).value),
      }),
    select: ({ attrs, onChange, options, value }) =>
      h(
        "select",
        {
          ...attrs,
          value,
          onChange: (event: Event) =>
            onChange((event.target as HTMLSelectElement).value),
        },
        options.map((option) =>
          h("option", { value: option.value }, option.label)
        )
      ),
    Disclosure: filterTreeDisclosure(
      { root: OpenModel, trigger: "h3", content: "section" },
      "kit-button"
    ),
  } as unknown as Parameters<typeof filterTreeControls>[0]);

  it("labels each field, and passes on what the reader enters", async () => {
    const field = vi.fn();
    const value = vi.fn();
    const add = vi.fn();
    await mountPart(() => () => [
      controls.Select({
        label: "Field",
        value: "name",
        part: "filter-select",
        options: [
          { value: "name", label: "Name" },
          { value: "age", label: "Age" },
        ],
        className: "mine",
        onChange: field,
      }),
      controls.Input({
        label: "Value",
        value: "30",
        type: "number",
        onChange: value,
      }),
      controls.Button({ label: "Add", part: "filter-add", onClick: add }),
    ]);
    const select = part("filter-select") as HTMLSelectElement;
    expect(select.getAttribute("aria-label")).toBe("Field");
    expect(select.className).toBe("mine");
    select.value = "age";
    select.dispatchEvent(new Event("change"));
    expect(field).toHaveBeenCalledExactlyOnceWith("age");

    const input = part("filter-input") as HTMLInputElement;
    expect(input.type).toBe("number");
    input.value = "31";
    input.dispatchEvent(new Event("input"));
    expect(value).toHaveBeenCalledExactlyOnceWith("31");
    part("filter-add").click();
    expect(add).toHaveBeenCalledOnce();
  });

  it("opens and closes the section through the library's own model", async () => {
    const onExpandedChange = vi.fn();
    await mountPart(
      () => () =>
        controls.Disclosure({
          label: "Advanced",
          expanded: false,
          summaryClassName: "mine",
          children: "Conditions",
          onExpandedChange,
        })
    );
    expect(part("filter-tree").dataset.open).toBe("false");
    expect(part("filter-tree-summary").className).toBe("kit-button mine");
    find("button.model").click();
    expect(onExpandedChange).toHaveBeenCalledExactlyOnceWith(true);
  });
});

describe("a side panel with one view", () => {
  it("shows its title and content without tabs, and closes from its button", async () => {
    const onClose = vi.fn();
    const onBodyKeyDown = vi.fn();
    const draw = (content: string | (() => string)) =>
      mountPart(
        () => () =>
          sidePanelParts(
            {
              dir: "rtl",
              side: "end",
              classNames: { sidePanelClose: "mine" },
              view: {
                bodyLabel: "Notes",
                closeLabel: "Close panel",
                selected: { key: "notes", label: "Notes", content },
              },
              onClose,
              onBodyKeyDown,
            } as unknown as Parameters<typeof sidePanelParts>[0],
            "kit",
            (attrs, label) => h("button", { ...attrs }, label)
          ).single()
      );
    const first = await draw("As given");
    const panel = part("side-panel");
    expect(panel.dir).toBe("rtl");
    expect(panel.dataset.side).toBe("end");
    expect(part("side-panel-header").textContent).toBe("Notes×");
    expect(part("side-panel-body").textContent).toBe("As given");
    const close = part("side-panel-close");
    expect(close.getAttribute("aria-label")).toBe("Close panel");
    close.click();
    expect(onClose).toHaveBeenCalledOnce();
    press(panel, "Escape");
    expect(onBodyKeyDown).toHaveBeenCalledOnce();
    first.unmount();

    await draw(() => "From a function");
    expect(part("side-panel-body").textContent).toBe("From a function");
  });
});

describe("the assistant's controls over a library's own", () => {
  const nothing = () => null;
  const controls = assistantKitControls({
    classPrefix: "kit",
    Composer: nothing,
    Menu: nothing,
    Sheet: nothing,
    button: (attrs, content) => h("button", { ...attrs }, content),
    select: ({ attrs, onChange, options, value }) =>
      h(
        "select",
        {
          ...attrs,
          value,
          onChange: (event: Event) =>
            onChange((event.target as HTMLSelectElement).value),
        },
        options.map((option) =>
          h("option", { value: option.value }, option.label)
        )
      ),
  });

  it("names a button that shows a glyph alone, and captions the others", async () => {
    const onClick = vi.fn();
    const button = (part: string, over: object) =>
      controls.Button({ label: "Send", part, onClick, ...over });
    await mountPart(() => () => [
      button("glyph", { icon: "↑", iconOnly: true, tooltip: "Send it" }),
      button("worded", { icon: "↑" }),
      button("own", { children: "Go", disabled: true }),
    ]);
    expect(part("glyph").textContent).toBe("↑");
    expect(part("glyph").getAttribute("aria-label")).toBe("Send");
    expect(part("glyph").title).toBe("Send it");
    expect(part("worded").textContent).toBe("↑Send");
    expect(part("own").textContent).toBe("Go");
    part("own").click();
    expect(onClick).not.toHaveBeenCalled();
    part("glyph").click();
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("names its panel, its window and the list of proposals", async () => {
    const approval = approvalKitControls(controls.Button, "kit-list");
    await mountPart(() => () => [
      controls.Panel({ label: "Assistant", part: "panel", children: "Hello" }),
      controls.Window({
        label: "Assistant window",
        part: "window",
        style: { width: "10px" },
        children: "Hi",
      }),
      controls.Badge({ label: "Busy", part: "badge", tone: "busy" }),
      approval.List({ label: "Changes", part: "list", children: "One" }),
    ]);
    expect(part("panel").getAttribute("aria-label")).toBe("Assistant");
    expect(part("window").getAttribute("aria-label")).toBe("Assistant window");
    expect(part("window").style.width).toBe("10px");
    expect(part("badge").dataset.tone).toBe("busy");
    expect(part("list").getAttribute("aria-label")).toBe("Changes");
    expect(part("list").className).toBe("kit-list");
  });

  it("changes the language the reader dictates in", async () => {
    const onChange = vi.fn();
    await mountPart(
      () => () =>
        controls.LanguageChip?.({
          label: "Language",
          part: "language",
          value: "en",
          options: [
            { value: "en", label: "English" },
            { value: "ar", label: "Arabic" },
          ],
          onChange,
        })
    );
    const chip = part("language") as HTMLSelectElement;
    expect(chip.getAttribute("aria-label")).toBe("Language");
    chip.value = "ar";
    chip.dispatchEvent(new Event("change"));
    expect(onChange).toHaveBeenCalledExactlyOnceWith("ar");
  });

  it("tells one set of suggestions from another", () => {
    const key = (...ids: string[]) =>
      assistantExampleIds(ids.map((id) => ({ id })));
    expect(key("a", "b")).toBe(key("a", "b"));
    expect(key("a", "b")).not.toBe(key("ab"));
  });
});

describe("the name of a saved view", () => {
  it("is kept on Enter and left on Escape, unless an input method owns the key", () => {
    const onCommit = vi.fn();
    const onCancel = vi.fn();
    const outside = vi.fn();
    const field = document.createElement("input");
    const menu = document.createElement("div");
    menu.append(field);
    document.body.append(menu);
    field.addEventListener(
      "keydown",
      savedViewNameKeys({ onCancel, onCommit })
    );
    menu.addEventListener("keydown", outside);

    press(field, "Enter", { isComposing: true });
    press(field, "Escape", { isComposing: true });
    expect(onCommit).not.toHaveBeenCalled();
    expect(onCancel).not.toHaveBeenCalled();
    expect(press(field, "Enter").defaultPrevented).toBe(true);
    expect(onCommit).toHaveBeenCalledOnce();
    outside.mockClear();
    expect(press(field, "Escape").defaultPrevented).toBe(true);
    expect(onCancel).toHaveBeenCalledOnce();
    // The menu around the field closes on the next one.
    expect(outside).not.toHaveBeenCalled();
    expect(press(field, "a").defaultPrevented).toBe(false);
  });
});

describe("what an overlay asks of a library's control", () => {
  it("keeps the control's own focus, and names a kit whose control has none", () => {
    const set = vi.fn();
    const ref = focusControlRef("Native", set) as (value: unknown) => void;
    const control = { focus: vi.fn() };
    ref(control);
    expect(set).toHaveBeenLastCalledWith(control);
    ref(null);
    expect(set).toHaveBeenLastCalledWith(null);
    expect(() => {
      ref({});
    }).toThrow("Native control must expose its supported focus method");
  });

  it("hands the element a component draws to the table's own ref", async () => {
    const ref = vi.fn();
    const { unmount } = await mountPart(() => {
      const root = useControlRoot(() => ({ ref }));
      return () => h(OpenModel, { ref: root, open: true });
    });
    expect(ref).toHaveBeenLastCalledWith(find("[data-open]"));
    unmount();
    expect(ref).toHaveBeenLastCalledWith(null);
  });

  it("starts at the first control a reader can Tab to", () => {
    document.body.innerHTML = `<div>
      <input type="hidden" /><button disabled></button>
      <button hidden></button><i tabindex="0" class="guard"></i>
      <button id="first"></button>
    </div>`;
    expect(firstTabbable(find("div"), ".guard")).toBe(find("#first"));
    expect(firstTabbable(find("i"))).toBeUndefined();
  });

  it("calls one listener or several, as Vue hands them over", () => {
    const one = vi.fn();
    const two = vi.fn();
    expect(eventHandlers(one)).toEqual([one]);
    expect(eventHandlers([one, undefined, two])).toEqual([one, two]);
    expect(eventHandlers(undefined)).toEqual([]);
  });

  it("shifts a panel off the scrollbar on the left of a right-to-left page", () => {
    const anchor = document.createElement("button");
    document.body.append(anchor);
    vi.spyOn(document.documentElement, "getBoundingClientRect").mockReturnValue(
      { width: window.innerWidth - 15 } as DOMRect
    );
    expect(anchoredPanelStyle("rtl", anchor).translate).toBe("15px 0");
    expect(anchoredPanelStyle("ltr", anchor).translate).toBe("0px 0");
  });
});
