import {
  type App,
  type Component,
  createApp,
  h,
  nextTick,
  shallowRef,
  type VNodeChild,
} from "vue";

/** What every shared suite needs of a Vue kit to draw its table. */
export interface VueKitTable {
  /** The kit's `DataTable`. */
  readonly DataTable: Component;
  /** Installs what the kit's components need on an app (a plugin). */
  readonly install?: (app: App) => void;
}

type Props = Readonly<Record<string, unknown>>;

/** A table on the page, driven through its props. */
export interface MountedTable {
  readonly root: HTMLElement;
  /** Draws the table again with these props changed. */
  readonly change: (next: Props) => Promise<void>;
  readonly unmount: () => void;
}

const BOX =
  'input[type="checkbox"]:not([aria-hidden="true"]), [role="checkbox"]';

/** Lets Vue draw and a UI library's own timers run. */
export async function settle(): Promise<void> {
  for (let turn = 0; turn < 4; turn += 1) {
    await nextTick();
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
}

/** Mounts a kit's table without a URL of its own, on a desktop by default. */
export async function mountTable(
  kit: VueKitTable,
  props: Props,
  slots: Readonly<Record<string, () => VNodeChild>> = {}
): Promise<MountedTable> {
  const current = shallowRef<Props>(props);
  const root = document.createElement("div");
  document.body.append(root);
  const app = createApp({
    render: () =>
      h(
        kit.DataTable,
        {
          rowKey: (row: { id: string }) => row.id,
          urlSync: false,
          forceMobile: false,
          ...current.value,
        },
        slots
      ),
  });
  kit.install?.(app);
  app.mount(root);
  await settle();
  return {
    root,
    async change(next) {
      current.value = { ...current.value, ...next };
      await settle();
    },
    unmount() {
      app.unmount();
      root.remove();
    },
  };
}

/** The selector of a part. */
export function part(name: string): string {
  return `[data-adapttable-part="${name}"]`;
}

/** The first element of a part, which has to be there. */
export function find<T extends HTMLElement = HTMLElement>(
  scope: ParentNode,
  selector: string
): T {
  const found = scope.querySelector<T>(selector);
  if (!found) throw new Error(`Missing ${selector}`);
  return found;
}

/** The checkbox assistive technology meets inside `scope`, or `scope` itself. */
export function boxIn(scope: Element | null): HTMLElement {
  if (!scope) throw new Error("the checkbox's place is not drawn");
  const box = scope.matches(BOX)
    ? scope
    : (scope.querySelector(BOX) ?? scope.closest(BOX));
  if (!(box instanceof HTMLElement))
    throw new Error("no checkbox is drawn in its place");
  return box;
}

/** Whether assistive technology hears the checkbox as checked. */
export function isChecked(box: HTMLElement): boolean {
  return box instanceof HTMLInputElement
    ? box.checked
    : box.getAttribute("aria-checked") === "true";
}

/** The text of the elements an id list names. */
export function textOfIds(ids: string): string {
  return ids
    .split(/\s+/)
    .map((id) => document.getElementById(id)?.textContent ?? "")
    .join(" ")
    .trim();
}

/** What a screen reader adds to a control's name. */
export function descriptionOf(control: HTMLElement): string {
  const ids = control.getAttribute("aria-describedby");
  const described = ids ? textOfIds(ids) : "";
  if (described !== "") return described;
  return control.getAttribute("aria-description") ?? control.title;
}

/** What the stylesheet's plain rules declare for an element, last one first. */
export function declared(sheet: CSSStyleSheet, element: Element, name: string) {
  return [...sheet.cssRules]
    .filter((rule): rule is CSSStyleRule => "selectorText" in rule)
    .filter((rule) => element.matches(rule.selectorText))
    .map((rule) => rule.style.getPropertyValue(name))
    .filter(Boolean)
    .at(-1);
}
