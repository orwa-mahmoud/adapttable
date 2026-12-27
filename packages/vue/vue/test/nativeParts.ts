/** Native stand-ins for a UI library's components, and a page to put them on. */
import {
  createApp,
  defineComponent,
  h,
  KeepAlive,
  nextTick,
  type ShallowRef,
  shallowRef,
  Teleport,
  type VNodeChild,
} from "vue";

const mounted: (() => void)[] = [];

/** Takes every mounted part off the page. */
export function clearPage(): void {
  for (const stop of mounted.splice(0)) stop();
  document.body.replaceChildren();
}

/** What {@link mountPart} gives a test. */
export interface MountedPart {
  /** The element the part is drawn in. */
  readonly host: HTMLElement;
  /** Whether the part is on the page or kept away, as a cached view is. */
  readonly shown: ShallowRef<boolean>;
  /** Takes the part off the page for good. */
  readonly unmount: () => void;
}

/** Puts a part on the page, in a view the app may put away and bring back. */
export async function mountPart(
  setup: () => () => VNodeChild
): Promise<MountedPart> {
  const host = document.createElement("div");
  document.body.append(host);
  const shown = shallowRef(true);
  const Part = defineComponent({ setup });
  const app = createApp({
    render: () =>
      h(KeepAlive, null, { default: () => (shown.value ? h(Part) : null) }),
  });
  app.mount(host);
  let live = true;
  const unmount = () => {
    if (live) app.unmount();
    live = false;
  };
  mounted.push(unmount);
  await settle();
  return { host, shown, unmount };
}

/** Waits for what the last action changed to be drawn. */
export async function settle(): Promise<void> {
  await nextTick();
  await nextTick();
  await nextTick();
}

/** Presses a key on an element. */
export function press(
  target: Element,
  key: string,
  init: KeyboardEventInit = {}
): KeyboardEvent {
  const event = new KeyboardEvent("keydown", {
    key,
    bubbles: true,
    cancelable: true,
    ...init,
  });
  target.dispatchEvent(event);
  return event;
}

/** Finds an element, and says which one is missing. */
export function find<T extends HTMLElement>(
  selector: string,
  root: ParentNode = document
): T {
  const found = root.querySelector<T>(selector);
  if (!found) throw new Error(`Missing ${selector}`);
  return found;
}

/**
 * A library's container that keeps its `open` model with the caller: it shows
 * the state, always draws its content, and asks for the other state when the
 * reader presses its own button.
 */
export const OpenModel = defineComponent({
  props: ["open"],
  emits: ["update:open"],
  setup:
    (props, { emit, slots }) =>
    () =>
      h("div", { "data-open": String(props.open) }, [
        h("button", {
          class: "model",
          onClick: () => emit("update:open", props.open !== true),
        }),
        slots.default?.(),
      ]),
});

/** A library's portal. */
export const Portal = defineComponent({
  props: ["to"],
  setup:
    (props, { slots }) =>
    () =>
      h(
        Teleport,
        { to: props.to as string | HTMLElement },
        slots.default?.() ?? []
      ),
});

/** A library's part that is one element of its own. */
export const element = (name: string) =>
  defineComponent({
    setup:
      (_, { slots }) =>
      () =>
        h(name, slots.default?.()),
  });
