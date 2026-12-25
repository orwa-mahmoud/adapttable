import { afterEach, describe, expect, it, vi } from "vitest";
import {
  type Component,
  createApp,
  createSSRApp,
  defineComponent,
  h,
  nextTick,
  shallowRef,
  type VNodeChild,
} from "vue";
import { renderToString } from "vue/server-renderer";

import {
  type ControlHintTipProps,
  fieldOnDemand,
  hintsOnDemand,
  type KitSurfaceStates,
  onDemand,
  statesOnDemand,
} from "../src/adapter";

const stops: (() => void)[] = [];
afterEach(() => {
  for (const stop of stops.splice(0)) stop();
  vi.restoreAllMocks();
});

/** A module that arrives, or fails, when the test says so. */
function module<TPart>() {
  let arrive = (_part: TPart): void => undefined;
  let fail = (_error: Error): void => undefined;
  const load = vi.fn(
    () =>
      new Promise<TPart>((resolve, reject) => {
        arrive = resolve;
        fail = reject;
      })
  );
  const settle = async () => {
    for (let turn = 0; turn < 4; turn += 1) await nextTick();
  };
  return {
    load,
    async arrive(part: TPart) {
      arrive(part);
      await settle();
    },
    async fail() {
      fail(new Error("offline"));
      await settle();
    },
  };
}
function mount(render: () => VNodeChild): HTMLElement {
  const root = document.createElement("div");
  document.body.append(root);
  const app = createApp({ render });
  app.mount(root);
  stops.push(() => {
    app.unmount();
    root.remove();
  });
  return root;
}
function get<T extends HTMLElement>(root: ParentNode, selector: string): T {
  const found = root.querySelector<T>(selector);
  if (!found) throw new Error(`Missing ${selector}`);
  return found;
}

describe("a module on demand", () => {
  it("is asked for once, and stays absent when it fails", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const part = module<string>();
    const demand = onDemand(part.load);
    expect(part.load).not.toHaveBeenCalled();
    demand.request();
    demand.request();
    await part.fail();
    demand.request();
    expect(part.load).toHaveBeenCalledOnce();
    expect(demand.loaded.value).toBeUndefined();
    expect(warn).toHaveBeenCalledOnce();
  });
});

describe("a field on demand", () => {
  const picker = defineComponent({
    props: ["value", "onChange"],
    setup:
      (props: { value: string; onChange: (value: string) => void }) => () =>
        h("span", { class: "picker" }, [
          h("input", {
            "aria-label": "Day",
            value: props.value,
            onInput: (event: Event) => {
              if (event.target instanceof HTMLInputElement)
                props.onChange(event.target.value);
            },
          }),
        ]),
  });
  function fixture() {
    const part = module<Component>();
    const Field = fieldOnDemand<{
      readonly value: string;
      readonly onChange: (value: string) => void;
    }>({
      name: "TestDateField",
      props: ["value", "onChange"],
      load: part.load,
      native: (props, attrs) =>
        h("input", {
          ...attrs,
          type: "date",
          value: props.value,
          onInput: (event: Event) => {
            if (event.target instanceof HTMLInputElement)
              props.onChange(event.target.value);
          },
        }),
    });
    const value = shallowRef("2026-10-01");
    const blurred = vi.fn();
    const field = () =>
      h("div", { onFocusout: blurred }, [
        h(Field, {
          value: value.value,
          onChange: (next: string) => {
            value.value = next;
          },
          onBlur: blurred,
        }),
      ]);
    return { part, value, blurred, field };
  }

  it("asks once for two fields, and keeps the value and the focus", async () => {
    const { part, value, blurred, field } = fixture();
    const root = mount(() => [field(), field()]);
    const native = get<HTMLInputElement>(root, "input");
    expect(native.type).toBe("date");
    native.focus();
    value.value = "2026-10-02";
    await part.arrive(picker);
    expect(part.load).toHaveBeenCalledOnce();
    const drawn = root.querySelectorAll<HTMLInputElement>(".picker input");
    expect([...drawn].map((input) => input.value)).toEqual([
      "2026-10-02",
      "2026-10-02",
    ]);
    expect(document.activeElement).toBe(drawn[0]);
    expect(blurred).not.toHaveBeenCalled();
    // A later field has it from the start.
    expect(mount(field).querySelector(".picker")).not.toBeNull();
  });

  it("tells an editor around it of no blur when the browser reports the swap as one", async () => {
    const { part, blurred, field } = fixture();
    const root = mount(field);
    const native = get<HTMLInputElement>(root, "input");
    native.focus();
    // Chrome blurs a focused field as it is taken off the page.
    const parent = native.parentElement!;
    const remove = parent.removeChild.bind(parent);
    parent.removeChild = <T extends Node>(child: T): T => {
      native.dispatchEvent(new FocusEvent("blur"));
      native.dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
      return remove(child);
    };
    await part.arrive(picker);
    const drawn = get<HTMLInputElement>(root, ".picker input");
    expect(document.activeElement).toBe(drawn);
    expect(blurred).not.toHaveBeenCalled();
    // The picker's own blur is told again.
    drawn.dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
    expect(blurred).toHaveBeenCalled();
  });

  it("waits for the reader who is typing in it", async () => {
    const { part, field } = fixture();
    const root = mount(field);
    const native = get<HTMLInputElement>(root, "input");
    native.focus();
    native.dispatchEvent(new KeyboardEvent("keydown", { key: "1" }));
    await part.arrive(picker);
    expect(root.querySelector("input")).toBe(native);
    expect(document.activeElement).toBe(native);
    native.blur();
    await nextTick();
    await nextTick();
    expect(root.querySelector(".picker")).not.toBeNull();
  });

  it("stays native when the picker does not load", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const { part, value, field } = fixture();
    const root = mount(field);
    await part.fail();
    const native = get<HTMLInputElement>(root, "input");
    native.value = "2026-10-03";
    native.dispatchEvent(new Event("input"));
    await nextTick();
    expect(native.type).toBe("date");
    expect(value.value).toBe("2026-10-03");
  });

  it("takes over the field a server drew, with the picker already here", async () => {
    const { part, field } = fixture();
    const html = await renderToString(createSSRApp({ render: field }));
    expect(part.load).not.toHaveBeenCalled();
    expect(html).toContain('type="date"');
    mount(field);
    await part.arrive(picker);
    const root = document.createElement("div");
    root.innerHTML = html;
    document.body.append(root);
    const warnings: string[] = [];
    const app = createSSRApp({ render: field });
    app.config.warnHandler = (message) => warnings.push(message);
    app.mount(root);
    stops.push(() => {
      app.unmount();
      root.remove();
    });
    expect(warnings).toEqual([]);
    await nextTick();
    expect(root.querySelector(".picker")).not.toBeNull();
  });
});

describe("a hint on demand", () => {
  const tip = defineComponent({
    props: ["text", "anchor", "open", "onClose"],
    setup: (props: ControlHintTipProps) => () =>
      props.open ? h("span", { role: "tooltip" }, props.text) : null,
  });
  const turn = () => new Promise((resolve) => setTimeout(resolve, 5));

  it("has the native title first, then the kit's tooltip on the same control", async () => {
    const part = module<Component>();
    const withHint = hintsOnDemand(part.load);
    const root = mount(() => [
      withHint({ text: "Save this view", name: "Save" }, (attrs) =>
        h("button", attrs, "Save")
      ),
      h("input"),
    ]);
    const button = get<HTMLButtonElement>(root, "button");
    expect(button.title).toBe("Save this view");
    expect(part.load).not.toHaveBeenCalled();
    button.dispatchEvent(new MouseEvent("pointerenter"));
    expect(part.load).toHaveBeenCalledOnce();
    await part.arrive(tip);
    await turn();
    expect(root.querySelector("button")).toBe(button);
    expect(button.hasAttribute("title")).toBe(false);
    expect(button.getAttribute("aria-description")).toBe("Save this view");
    expect(get(root, '[role="tooltip"]').textContent).toBe("Save this view");
    const field = get(root, "input");
    field.focus();
    button.dispatchEvent(new MouseEvent("pointerleave"));
    await turn();
    expect(root.querySelector('[role="tooltip"]')).toBeNull();
    expect(document.activeElement).toBe(field);
  });

  it("stays closed when its control was disabled under it and is enabled again", async () => {
    const part = module<Component>();
    const withHint = hintsOnDemand(part.load);
    const disabled = shallowRef(false);
    const root = mount(() =>
      withHint(
        { text: "Send", name: "Send", disabled: disabled.value },
        (attrs) => h("button", { ...attrs, disabled: disabled.value }, "Send")
      )
    );
    const button = get<HTMLButtonElement>(root, "button");
    button.dispatchEvent(new MouseEvent("pointerenter"));
    await part.arrive(tip);
    await turn();
    expect(root.querySelector('[role="tooltip"]')).not.toBeNull();
    // A browser tells a disabled button neither that the pointer left nor the
    // focus.
    disabled.value = true;
    await turn();
    expect(button.title).toBe("Send");
    disabled.value = false;
    await turn();
    expect(root.querySelector("button")).toBe(button);
    expect(root.querySelector('[role="tooltip"]')).toBeNull();
  });

  it("closes on Escape and on a press, and keeps the title when it fails", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const part = module<Component>();
    const withHint = hintsOnDemand(part.load);
    const root = mount(() =>
      withHint({ text: "Save", name: "Save" }, (attrs) => h("button", attrs))
    );
    const button = get<HTMLButtonElement>(root, "button");
    button.dispatchEvent(new MouseEvent("pointerenter"));
    await part.arrive(tip);
    for (const close of [
      () =>
        document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })),
      () => button.dispatchEvent(new MouseEvent("pointerdown")),
    ]) {
      button.dispatchEvent(new MouseEvent("pointerenter"));
      await turn();
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Shift" }));
      expect(root.querySelector('[role="tooltip"]')).not.toBeNull();
      close();
      await turn();
      expect(root.querySelector('[role="tooltip"]')).toBeNull();
    }
    const lost = module<Component>();
    const withLostHint = hintsOnDemand(lost.load);
    const other = get<HTMLButtonElement>(
      mount(() =>
        withLostHint({ text: "Save", name: "Save" }, (attrs) =>
          h("button", attrs)
        )
      ),
      "button"
    );
    other.dispatchEvent(new MouseEvent("pointerenter"));
    await lost.fail();
    await turn();
    expect(other.title).toBe("Save");
  });
});

describe("who a hint opens for", () => {
  const tip = defineComponent({
    props: ["text", "anchor", "open", "onClose"],
    setup: (props: ControlHintTipProps) => () =>
      props.open ? h("span", { role: "tooltip" }, props.text) : null,
  });
  const turn = () => new Promise((resolve) => setTimeout(resolve, 5));
  async function hinted() {
    const part = module<Component>();
    const withHint = hintsOnDemand(part.load);
    const root = mount(() =>
      withHint({ text: "Save", name: "Save" }, (attrs) => h("button", attrs))
    );
    const button = get<HTMLButtonElement>(root, "button");
    /** Focuses the button by the keyboard, or by a press. */
    const focusBy = (keyboard: boolean) => {
      vi.spyOn(button, "matches").mockReturnValue(keyboard);
      button.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    };
    return { part, root, button, focusBy };
  }

  it("the keyboard's focus, and not the focus a press leaves", async () => {
    const { part, root, focusBy } = await hinted();
    focusBy(false);
    expect(part.load).toHaveBeenCalledOnce();
    await part.arrive(tip);
    await turn();
    expect(root.querySelector('[role="tooltip"]')).toBeNull();
    focusBy(true);
    await turn();
    expect(get(root, '[role="tooltip"]').textContent).toBe("Save");
  });

  it("a pointer that hovers, and not a finger", async () => {
    const { part, root, button } = await hinted();
    const touch = new MouseEvent("pointerenter");
    Object.defineProperty(touch, "pointerType", { value: "touch" });
    button.dispatchEvent(touch);
    await turn();
    expect(part.load).not.toHaveBeenCalled();
    expect(root.querySelector('[role="tooltip"]')).toBeNull();
  });

  it("nothing on a control without a hint", () => {
    const part = module<Component>();
    const withHint = hintsOnDemand(part.load);
    const root = mount(() =>
      withHint({ text: undefined, name: "Save" }, (attrs) =>
        h("button", attrs, "Save")
      )
    );
    const button = get<HTMLButtonElement>(root, "button");
    button.dispatchEvent(new MouseEvent("pointerenter"));
    expect(button.hasAttribute("title")).toBe(false);
    expect(part.load).not.toHaveBeenCalled();
  });
});

describe("a surface state on demand", () => {
  const button = ({
    attrs,
    content,
  }: {
    readonly attrs: Readonly<Record<string, unknown>>;
    readonly content: VNodeChild;
  }) => h("button", attrs, [content]);
  const failure = (retry: () => void) => ({
    attrs: { role: "alert", "data-adapttable-part": "error" },
    title: "Failed",
    message: "Try again",
    retry: { attrs: { class: "retry", onClick: retry }, label: "Retry" },
  });
  const kit: KitSurfaceStates = {
    Error: ({ title, message, retry }) =>
      h("div", { class: "kit-alert", role: "alert" }, [
        title,
        message,
        retry ? h("button", retry.attrs, retry.label) : null,
      ]),
  };

  it("says a failure once, in one element, with its button all along", async () => {
    const part = module<KitSurfaceStates>();
    const states = statesOnDemand(part.load, button);
    const retry = vi.fn();
    const root = mount(() => states.Error(failure(retry)));
    const alert = get(root, '[data-adapttable-part="error"]');
    expect(alert.getAttribute("role")).toBe("alert");
    expect(alert.textContent).toBe("FailedTry againRetry");
    get(root, ".retry").click();
    await part.arrive(kit);
    expect(get(root, '[data-adapttable-part="error"]')).toBe(alert);
    expect(alert.querySelector(".kit-alert")).not.toBeNull();
    expect(alert.textContent).toBe("FailedTry againRetry");
    expect(root.querySelectorAll('[role="alert"]')).toHaveLength(1);
    // Its text was said when the plain markup came.
    expect(alert.getAttribute("aria-live")).toBe("off");
    get(root, ".retry").click();
    expect(retry).toHaveBeenCalledTimes(2);
    // The next failure is the kit's from the start, and is said.
    const next = mount(() => states.Error(failure(retry)));
    expect(next.querySelector(".kit-alert")).not.toBeNull();
    expect(get(next, '[role="alert"]').hasAttribute("aria-live")).toBe(false);
  });

  it("keeps the plain button under a reader who has reached it", async () => {
    const part = module<KitSurfaceStates>();
    const states = statesOnDemand(part.load, button);
    const root = mount(() => states.Error(failure(vi.fn())));
    const retry = get(root, ".retry");
    retry.focus();
    await part.arrive(kit);
    expect(document.activeElement).toBe(retry);
    expect(root.querySelector(".kit-alert")).toBeNull();
  });

  it("draws an empty table and a refresh plain, then as the kit does", async () => {
    const part = module<KitSurfaceStates>();
    const states = statesOnDemand(part.load, button);
    const clear = vi.fn();
    const root = mount(() => [
      states.Empty({
        attrs: { role: "status", class: "empty" },
        message: "No match",
        clear: { attrs: { class: "clear", onClick: clear }, label: "Clear" },
      }),
      states.Refreshing({
        attrs: { role: "status", class: "refresh" },
        label: "Loading",
      }),
    ]);
    expect(get(root, ".empty").textContent).toBe("No matchClear");
    get(root, ".clear").click();
    expect(clear).toHaveBeenCalledOnce();
    expect(get(root, ".refresh").textContent).toBe("Loading");
    // A kit without a refresh line of its own keeps the plain one.
    await part.arrive({
      Empty: ({ message }) => h("em", message),
    });
    expect(get(root, ".empty em").textContent).toBe("No match");
    expect(get(root, ".refresh").textContent).toBe("Loading");
    expect(part.load).toHaveBeenCalledOnce();
  });

  it("draws a refresh with the kit's own line", async () => {
    const part = module<KitSurfaceStates>();
    const states = statesOnDemand(part.load, button);
    const root = mount(() =>
      states.Refreshing({ attrs: { class: "refresh" }, label: "Loading" })
    );
    await part.arrive({ Refreshing: ({ label }) => h("progress", label) });
    expect(get(root, ".refresh progress").textContent).toBe("Loading");
  });

  it("stays plain when the kit's control does not load", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const part = module<KitSurfaceStates>();
    const states = statesOnDemand(part.load, button);
    const root = mount(() => states.Error(failure(vi.fn())));
    await part.fail();
    expect(get(root, '[role="alert"]').textContent).toBe(
      "FailedTry againRetry"
    );
  });
});
