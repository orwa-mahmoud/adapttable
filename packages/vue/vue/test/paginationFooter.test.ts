import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, h } from "vue";

import { createPaginationFooter } from "../src/layout/paginationFooter";
import type {
  PaginationFooterControls,
  PaginationFooterProps,
} from "../src/layout/paginationFooterChrome";

/** Native controls, as the unstyled kit draws them. */
const CONTROLS: PaginationFooterControls = {
  Select: ({ attrs, value, options, onChange }) =>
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
  Button: ({ attrs, content }) =>
    h("button", { type: "button", ...attrs }, [content]),
};

const PaginationFooter = createPaginationFooter(CONTROLS);
const releases: (() => void)[] = [];

afterEach(() => {
  for (const release of releases.splice(0)) release();
});

function mount(props: PaginationFooterProps): HTMLElement {
  const root = document.createElement("div");
  document.body.append(root);
  const app = createApp({ render: () => h(PaginationFooter, props) });
  app.mount(root);
  releases.push(() => {
    app.unmount();
    root.remove();
  });
  return root;
}

const button = (root: HTMLElement, name: string): HTMLButtonElement => {
  const found = root.querySelector<HTMLButtonElement>(`[aria-label="${name}"]`);
  if (!found) throw new Error(`no button named ${name}`);
  return found;
};

describe("createPaginationFooter", () => {
  const base = {
    page: 2,
    totalPages: 4,
    limit: 10,
    pageSizeOptions: [10, 25],
    total: 35,
    fromIndex: 11,
    toIndex: 20,
  };

  it("draws the kit's pager and moves from the drawn page", () => {
    const onPageChange = vi.fn();
    const onLimitChange = vi.fn();
    const root = mount({ ...base, onPageChange, onLimitChange });
    expect(button(root, "Go to page 2").getAttribute("aria-current")).toBe(
      "page"
    );
    button(root, "Next page").click();
    button(root, "Previous page").click();
    button(root, "Go to page 4").click();
    expect(onPageChange.mock.calls).toEqual([[3], [1], [4]]);
    const select = root.querySelector<HTMLSelectElement>(
      '[data-adapttable-part="rows-per-page"]'
    )!;
    select.value = "25";
    select.dispatchEvent(new Event("change"));
    expect(onLimitChange).toHaveBeenCalledWith(25);
  });

  it("steps from the live page when the host gives it a step", () => {
    const onPageChange = vi.fn();
    const onPageStep = vi.fn();
    const root = mount({
      ...base,
      onPageChange,
      onPageStep,
      onLimitChange: vi.fn(),
      labels: { nextPage: "Weiter" },
    });
    button(root, "Weiter").click();
    button(root, "Previous page").click();
    expect(onPageStep.mock.calls).toEqual([[1], [-1]]);
    expect(onPageChange).not.toHaveBeenCalled();
  });
});
