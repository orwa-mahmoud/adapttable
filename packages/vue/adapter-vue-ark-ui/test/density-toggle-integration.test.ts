import type { TableDensity } from "@adapttable/vue";
import { afterEach, expect, it, vi } from "vitest";
import {
  createApp,
  createSSRApp,
  defineComponent,
  h,
  KeepAlive,
  nextTick,
  shallowRef,
} from "vue";
import { renderToString } from "vue/server-renderer";

import { DataTable } from "../src";
import { cards } from "../src/cards";
import { densityChooser } from "../src/density";

interface Row {
  id: string;
  name: string;
}
const base = {
  data: [{ id: "a", name: "Ada" }],
  columns: [{ key: "name" as const }],
  rowKey: (row: Row) => row.id,
  urlSync: false,
  forceMobile: false,
  paginationMode: "paged" as const,
};
const stops: (() => void)[] = [];
afterEach(() => {
  for (const stop of stops.splice(0)) stop();
  document.body.replaceChildren();
});
async function flush() {
  await nextTick();
  await new Promise((resolve) => setTimeout(resolve, 20));
  await nextTick();
}
function target<T extends HTMLElement>(host: ParentNode, selector: string): T {
  const node = host.querySelector<T>(selector);
  if (!node) throw new Error(`Missing ${selector}`);
  return node;
}
function group(host: ParentNode) {
  return target(host, '[data-adapttable-part="density-toggle"]');
}
/** The native radio Ark UI draws inside the choice whose text is `label`. */
function choice(host: ParentNode, label: string): HTMLInputElement {
  const item = [
    ...group(host).querySelectorAll<HTMLLabelElement>(
      '[data-scope="radio-group"][data-part="item"]'
    ),
  ].find((node) => node.textContent?.trim() === label);
  const input = item?.querySelector<HTMLInputElement>('input[type="radio"]');
  if (!input) throw new Error(`Missing density ${label}`);
  return input;
}
function mount(render: () => ReturnType<typeof h>) {
  const host = document.createElement("div");
  document.body.append(host);
  const app = createApp({ render });
  app.mount(host);
  stops.push(() => app.unmount());
  return host;
}

it("preserves the host value on rejection, admits repeated requests and uses the latest callback", async () => {
  const density = shallowRef<TableDensity>("comfortable");
  const first = vi.fn();
  const accepted = vi.fn((value: TableDensity) => {
    density.value = value;
  });
  const callback = shallowRef<(value: TableDensity) => void>(first);
  const feature = densityChooser();
  const host = mount(() =>
    h(DataTable<Row>, {
      ...base,
      density: density.value,
      onDensityChange: callback.value,
      features: [feature],
      classNames: {
        densitySelect: "legacy-density",
        densityToggle: "custom-density",
      },
    })
  );
  await flush();
  const comfortable = choice(host, "Comfortable");
  const compact = choice(host, "Compact");
  expect(group(host).classList.contains("legacy-density")).toBe(true);
  expect(group(host).classList.contains("custom-density")).toBe(true);
  expect(group(host).getAttribute("aria-label")).toBeTruthy();
  expect(group(host).getAttribute("role")).toBe("radiogroup");
  expect(comfortable.name).toBe(compact.name);
  expect(comfortable.name).not.toBe("");
  comfortable.click();
  await flush();
  expect(first).not.toHaveBeenCalled();
  compact.click();
  await flush();
  // The host rejected: the native radios go back to the value it holds.
  expect(comfortable.checked).toBe(true);
  expect(compact.checked).toBe(false);
  compact.click();
  await flush();
  expect(first.mock.calls).toEqual([["compact"], ["compact"]]);
  expect(comfortable.checked).toBe(true);
  expect(compact.checked).toBe(false);
  expect(target(host, "[data-density]").getAttribute("data-density")).toBe(
    "comfortable"
  );
  callback.value = accepted;
  await flush();
  compact.click();
  await flush();
  expect(first).toHaveBeenCalledTimes(2);
  expect(accepted).toHaveBeenCalledExactlyOnceWith("compact");
  expect(compact.checked).toBe(true);
  expect(comfortable.checked).toBe(false);
  compact.click();
  await flush();
  expect(accepted).toHaveBeenCalledTimes(1);
  expect(compact.checked).toBe(true);
  comfortable.click();
  await flush();
  expect(accepted.mock.calls).toEqual([["compact"], ["comfortable"]]);
  density.value = "compact";
  await flush();
  expect(compact.checked).toBe(true);
  expect(choice(host, "Compact")).toBe(compact);
  expect(target(host, "[data-density]").getAttribute("data-density")).toBe(
    "compact"
  );
});

it.each(["ltr", "rtl"] as const)(
  "keeps visible mobile choices as one native radio group in %s",
  async (dir) => {
    const changed = vi.fn();
    const host = mount(() =>
      h(DataTable<Row>, {
        ...base,
        forceMobile: true,
        dir,
        density: "comfortable",
        onDensityChange: changed,
        features: [cards(), densityChooser()],
      })
    );
    await flush();
    const comfortable = choice(host, "Comfortable");
    const compact = choice(host, "Compact");
    expect(group(host).getAttribute("dir")).toBe(dir);
    expect(group(host).getAttribute("role")).toBe("radiogroup");
    expect(host.querySelectorAll("article")).toHaveLength(1);
    expect(group(host).querySelectorAll('input[type="radio"]')).toHaveLength(2);
    expect(
      host
        .querySelector('[data-adapttable-part="rows-per-page"]')
        ?.getAttribute("role")
    ).toBe("combobox");
    expect(group(host).querySelector('[role="combobox"]')).toBeNull();
    // Each radio is named by its own visible text.
    expect(
      document
        .getElementById(compact.getAttribute("aria-labelledby") ?? "")
        ?.textContent?.trim()
    ).toBe("Compact");
    compact.focus();
    expect(document.activeElement).toBe(compact);
    compact.click();
    await flush();
    expect(changed).toHaveBeenCalledExactlyOnceWith("compact");
    expect(document.activeElement).toBe(compact);
    expect(comfortable.checked).toBe(true);
  }
);

it("hydrates visible, localized radio choices and preserves their initial selected state", async () => {
  const density = shallowRef<TableDensity>("compact");
  const component = defineComponent({
    render: () =>
      h(DataTable<Row>, {
        ...base,
        dir: "rtl",
        density: density.value,
        labels: {
          density: "Density choice",
          densityComfortable: "Roomy",
          densityCompact: "Dense",
        },
        onDensityChange: (value) => {
          density.value = value;
        },
        features: [densityChooser()],
      }),
  });
  const html = await renderToString(createSSRApp(component));
  expect(html).toContain("Roomy");
  expect(html).toContain("Dense");
  const host = document.createElement("div");
  host.innerHTML = html;
  document.body.append(host);
  const serverGroup = group(host);
  const serverChoice = choice(host, "Dense");
  const warn = vi.spyOn(console, "warn");
  const error = vi.spyOn(console, "error");
  const app = createSSRApp(component);
  app.mount(host);
  stops.push(() => app.unmount());
  await flush();
  expect(group(host)).toBe(serverGroup);
  expect(choice(host, "Dense")).toBe(serverChoice);
  expect(serverChoice.checked).toBe(true);
  expect(group(host).getAttribute("aria-label")).toBe("Density choice");
  choice(host, "Roomy").click();
  await flush();
  expect(density.value).toBe("comfortable");
  expect(choice(host, "Roomy").checked).toBe(true);
  expect(serverChoice.checked).toBe(false);
  expect(
    [...warn.mock.calls, ...error.mock.calls].filter((args) =>
      args.some((arg) => /hydration/i.test(String(arg)))
    )
  ).toEqual([]);
});

it("retires a cached table's requests and restores its checked state when it returns", async () => {
  const shown = shallowRef(true);
  const changed = vi.fn();
  const features = [densityChooser()];
  const host = mount(() =>
    h(KeepAlive, null, {
      default: () =>
        shown.value
          ? h(DataTable<Row>, {
              ...base,
              key: "table",
              density: "compact",
              features,
              onDensityChange: changed,
            })
          : h("span"),
    })
  );
  await flush();
  const original = choice(host, "Comfortable");
  shown.value = false;
  await flush();
  original.click();
  await flush();
  expect(changed).not.toHaveBeenCalled();
  shown.value = true;
  await flush();
  expect(choice(host, "Comfortable")).toBe(original);
  expect(choice(host, "Compact").checked).toBe(true);
  expect(original.checked).toBe(false);
  original.click();
  await flush();
  expect(changed).toHaveBeenCalledExactlyOnceWith("comfortable");
  expect(choice(host, "Compact").checked).toBe(true);
  expect(original.checked).toBe(false);
});
