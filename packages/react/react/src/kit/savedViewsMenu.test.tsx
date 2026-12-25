import { defaultLabels } from "@adapttable/core/binding";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { testPrimitives } from "../internal/testPrimitives";
import { createMemoryAdapter } from "../url/adapter";
import { createSavedViewsMenu } from "./savedViewsMenu";

const look = {
  panel: { maxHeight: 360 },
  row: {},
  divider: {},
  saveRow: {},
  nameInput: {},
};
const Menu = createSavedViewsMenu(
  { ...testPrimitives, deleteIcon: "×" },
  () => look
);
const part = (name: string) =>
  document.querySelector(`[data-adapttable-part="${name}"]`);

function storage() {
  const store = new Map<string, string>();
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
  };
}

function mount(url = "t.q=ada", views = storage()) {
  const urlAdapter = createMemoryAdapter(url);
  render(
    <Menu
      options={{
        storageKey: "views",
        storage: views,
        urlAdapter,
        urlKey: "t",
      }}
      labels={defaultLabels}
    />
  );
  fireEvent.click(
    screen.getByRole("button", { name: defaultLabels.savedViews })
  );
  return urlAdapter;
}

describe("createSavedViewsMenu — focus", () => {
  const save = (name: string) => {
    fireEvent.change(screen.getByLabelText(defaultLabels.viewName), {
      target: { value: name },
    });
    fireEvent.click(part("views-save")!);
  };

  it("goes back to the button when a view is applied", () => {
    mount();
    save("Mine");
    const view = screen.getByRole("button", { name: "Mine" });
    view.focus();
    fireEvent.click(view);
    expect(
      screen.getByRole("button", { name: defaultLabels.savedViews })
    ).toHaveFocus();
  });

  it("stays in the panel when a view is deleted", async () => {
    mount();
    save("Mine");
    save("Team");
    const remove = screen.getByRole("button", { name: /: Mine$/ });
    remove.focus();
    fireEvent.click(remove);
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Team" })).toHaveFocus();
    });
  });
});

describe("createSavedViewsMenu", () => {
  it("saves the current view, keeps the panel open and the name field focused", () => {
    mount();
    expect(screen.queryByRole("separator")).toBeNull();
    const field = screen.getByLabelText(defaultLabels.viewName);
    const save = part("views-save")!;
    expect(save).toBeDisabled();
    fireEvent.change(field, { target: { value: "  Mine  " } });
    fireEvent.click(save);

    expect(screen.getByRole("button", { name: "Mine" })).toBeInTheDocument();
    expect(field).toHaveValue("");
    expect(field).toHaveFocus();
    expect(screen.getByRole("separator")).toBeInTheDocument();
  });

  it("saves on Enter, but not on the one that ends a composed word", () => {
    mount();
    const field = screen.getByLabelText(defaultLabels.viewName);
    fireEvent.keyDown(field, { key: "Enter" });
    expect(part("views-item")).toBeNull();

    fireEvent.change(field, { target: { value: "東京" } });
    fireEvent.keyDown(field, { key: "Enter", isComposing: true });
    expect(part("views-item")).toBeNull();

    fireEvent.keyDown(field, { key: "Enter" });
    expect(part("views-item")).toHaveTextContent("東京");
    expect(field).toHaveValue("");
  });

  it("offers no change to a view the reader may only apply", () => {
    const views = storage();
    views.setItem(
      "views",
      JSON.stringify([{ name: "Shared", search: "t.q=c", readOnly: true }])
    );
    mount("t.q=ada", views);
    expect(part("views-item")).toHaveTextContent("Shared");
    expect(part("views-delete")).toBeDisabled();

    const field = screen.getByLabelText(defaultLabels.viewName);
    fireEvent.change(field, { target: { value: "Shared" } });
    expect(part("views-save")).toBeDisabled();
  });

  it("applies a view and closes, or deletes one and stays open", () => {
    const urlAdapter = mount();
    const field = screen.getByLabelText(defaultLabels.viewName);
    fireEvent.change(field, { target: { value: "Mine" } });
    fireEvent.click(part("views-save")!);
    fireEvent.change(field, { target: { value: "Other" } });
    fireEvent.click(part("views-save")!);

    fireEvent.click(
      screen.getByRole("button", { name: `${defaultLabels.deleteView}: Other` })
    );
    expect(screen.queryByRole("button", { name: "Other" })).toBeNull();
    expect(part("views-panel")).not.toBeNull();

    urlAdapter.setSearch("t.q=changed");
    fireEvent.click(screen.getByRole("button", { name: "Mine" }));
    expect(urlAdapter.getSearch()).toContain("t.q=ada");
    expect(part("views-panel")).toBeNull();
  });

  it("clears a typed name on Escape first, then closes", () => {
    mount();
    const field = screen.getByLabelText(defaultLabels.viewName);
    act(() => field.focus());
    fireEvent.change(field, { target: { value: "Min" } });
    fireEvent.keyDown(field, { key: "Escape" });
    expect(field).toHaveValue("");
    expect(part("views-panel")).not.toBeNull();
    fireEvent.keyDown(field, { key: "Escape" });
    expect(part("views-panel")).toBeNull();
  });

  it("says that a view was not kept, in a kit without a text of its own", () => {
    const { Text: _text, ...rest } = testPrimitives;
    const Plain = createSavedViewsMenu(
      { ...rest, deleteIcon: "×" },
      () => look
    );
    const views = storage();
    render(
      <Plain
        options={{
          storageKey: "views",
          storage: {
            ...views,
            setItem: () => {
              throw new Error("quota");
            },
          },
          urlAdapter: createMemoryAdapter("q=ada"),
        }}
        labels={defaultLabels}
      />
    );
    fireEvent.click(
      screen.getByRole("button", { name: defaultLabels.savedViews })
    );
    expect(screen.queryByRole("alert")).toBeNull();
    fireEvent.change(screen.getByLabelText(defaultLabels.viewName), {
      target: { value: "Mine" },
    });
    fireEvent.click(part("views-save")!);
    expect(screen.getByRole("alert")).toHaveTextContent(
      defaultLabels.savedViewsError
    );
  });

  it("closes on Escape and hands focus back to its button", () => {
    mount();
    fireEvent.keyDown(screen.getByLabelText(defaultLabels.viewName), {
      key: "Escape",
    });
    expect(part("views-panel")).toBeNull();
    expect(
      screen.getByRole("button", { name: defaultLabels.savedViews })
    ).toHaveFocus();
  });
});
