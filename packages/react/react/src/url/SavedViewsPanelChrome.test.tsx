/**
 * The saved-views management panel.
 *
 * The slots are plain HTML: what is being tested is what core decides — the
 * card's title, which controls exist on which row and in what order, what each
 * one does, that applying a view is clicking its name, and that renaming can be
 * abandoned without changing anything.
 */
import { act, fireEvent, render, screen } from "@testing-library/react";
import { type CSSProperties, forwardRef, useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { expectPressArea } from "../../test/kit/pressArea";
import { MOBILE_MEDIA_QUERY } from "../hooks/useIsMobile";
import {
  SavedViewsPanelChrome,
  type SavedViewsPanelSlots,
} from "./SavedViewsPanelChrome";
import type { SavedView } from "./useSavedViews";

afterEach(() => vi.unstubAllGlobals());

const VIEWS: SavedView[] = [
  { name: "Mine", search: "t.q=a" },
  { name: "Team", search: "t.q=b", isDefault: true },
];

const slots: SavedViewsPanelSlots = {
  Surface: ({ children, title, footer, ...rest }) => (
    <div {...rest}>
      <h2>{title}</h2>
      {children}
      {footer && <footer>{footer}</footer>}
    </div>
  ),
  Empty: ({ message }) => <p>{message}</p>,
  Input: ({ label, value, onChange, onCommit, onCancel }) => (
    <input
      aria-label={label}
      value={value}
      onChange={(event) => {
        onChange(event.target.value);
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter") onCommit();
        if (event.key === "Escape") onCancel();
      }}
    />
  ),
  Row: ({
    name,
    viewName,
    isEditing,
    isDefault,
    defaultLabel,
    onApply,
    applyLabel,
    controls,
    ...rest
  }) => (
    <div {...rest}>
      {isEditing ? (
        name
      ) : (
        <button type="button" title={applyLabel} onClick={onApply}>
          {viewName}
        </button>
      )}
      {isDefault && <em>{defaultLabel}</em>}
      {controls.map((control) => (
        <button
          key={control.key}
          type="button"
          data-control={control.key}
          aria-label={control.label}
          aria-pressed={control.pressed}
          disabled={!control.onPress}
          onClick={control.onPress}
        >
          {control.icon}
        </button>
      ))}
    </div>
  ),
};

/** The rename field as a kit that hands its ref over writes it. */
const RefInput = forwardRef<
  HTMLInputElement,
  Omit<Parameters<SavedViewsPanelSlots["Input"]>[0], "ref">
>(function RefInput({ label, value, onChange }, ref) {
  return (
    <input
      ref={ref}
      aria-label={label}
      value={value}
      onChange={(event) => {
        onChange(event.target.value);
      }}
    />
  );
});

function renderPanel(
  over: Partial<Parameters<typeof SavedViewsPanelChrome>[0]> = {}
) {
  const handlers = {
    onApply: vi.fn(),
    onRename: vi.fn(),
    onMove: vi.fn(),
    onSetDefault: vi.fn(),
    onRemove: vi.fn(),
  };
  render(
    <SavedViewsPanelChrome
      views={VIEWS}
      slots={slots}
      {...handlers}
      {...over}
    />
  );
  return handlers;
}

/** The controls one row offers, in the order the chrome hands them over. */
const controlKeysOfRow = (index: number) =>
  Array.from(
    document
      .querySelectorAll('[data-adapttable-part="saved-view-row"]')
      [index]?.querySelectorAll("[data-control]") ?? []
  ).map((node) => node.getAttribute("data-control"));

/** A frame, in which focus settles after its control went away. */
const settle = () =>
  act(
    () =>
      new Promise<void>((resolve) => {
        requestAnimationFrame(() => {
          resolve();
        });
      })
  );

describe("SavedViewsPanelChrome — focus", () => {
  it("draws a rename field written with forwardRef, and focuses it", () => {
    renderPanel({ slots: { ...slots, Input: RefInput } });
    fireEvent.click(screen.getByRole("button", { name: "Rename view: Mine" }));
    expect(screen.getByRole("textbox")).toHaveValue("Mine");
    expect(screen.getByRole("textbox")).toHaveFocus();
  });

  it("leaves the focus where the reader moved it when the page draws again", () => {
    const page = () => (
      <>
        <input aria-label="Search" />
        <SavedViewsPanelChrome
          views={VIEWS}
          slots={{ ...slots, Input: RefInput }}
          onApply={vi.fn()}
          onRename={vi.fn()}
          onMove={vi.fn()}
          onSetDefault={vi.fn()}
          onRemove={vi.fn()}
        />
      </>
    );
    const { rerender } = render(page());
    fireEvent.click(screen.getByRole("button", { name: "Rename view: Mine" }));
    const search = screen.getByRole("textbox", { name: "Search" });
    act(() => search.focus());

    rerender(page());

    expect(screen.getAllByRole("textbox")).toHaveLength(2);
    expect(search).toHaveFocus();
  });

  function LivePanel() {
    const [views, setViews] = useState(VIEWS);
    return (
      <SavedViewsPanelChrome
        views={views}
        slots={slots}
        onApply={vi.fn()}
        onMove={vi.fn()}
        onSetDefault={vi.fn()}
        onRename={(from, to) => {
          setViews(
            views.map((v) => (v.name === from ? { ...v, name: to } : v))
          );
        }}
        onRemove={(name) => {
          setViews(views.filter((view) => view.name !== name));
        }}
      />
    );
  }
  const press = async (row: number, control: string) => {
    const button = document
      .querySelectorAll('[data-adapttable-part="saved-view-row"]')
      [row]!.querySelector<HTMLElement>(`[data-control="${control}"]`)!;
    button.focus();
    fireEvent.click(button);
    await settle();
  };

  it("stays in the panel when a view is deleted", async () => {
    render(<LivePanel />);
    await press(0, "remove");
    expect(screen.getByRole("button", { name: "Team" })).toHaveFocus();
  });

  it.each(["Enter", "Escape"])(
    "stays on the view when %s ends its rename",
    async (key) => {
      render(<LivePanel />);
      await press(0, "rename");
      const field = screen.getByRole("textbox");
      field.focus();
      fireEvent.change(field, { target: { value: "Ours" } });
      fireEvent.keyDown(field, { key });
      await settle();
      const row = document.querySelector(
        '[data-adapttable-part="saved-view-row"]'
      );
      expect(row).toContainElement(document.activeElement as HTMLElement);
    }
  );
});

describe("SavedViewsPanelChrome", () => {
  it("titles the card and lists every view", () => {
    renderPanel();

    expect(
      screen.getByRole("heading", { name: "Saved views" })
    ).toBeInTheDocument();
    expect(
      document.querySelectorAll('[data-adapttable-part="saved-view-row"]')
    ).toHaveLength(2);
  });

  it("says a change was not kept while the views carry an error", () => {
    const panel = (error?: unknown) => (
      <SavedViewsPanelChrome
        views={VIEWS}
        slots={slots}
        onApply={vi.fn()}
        onRename={vi.fn()}
        onMove={vi.fn()}
        onSetDefault={vi.fn()}
        onRemove={vi.fn()}
        error={error}
      />
    );
    const { rerender } = render(panel());
    expect(screen.queryByRole("alert")).toBeNull();

    rerender(panel(new Error("QuotaExceededError")));
    expect(screen.getByRole("alert")).toHaveTextContent(
      /^Saved views could not be updated$/
    );
    expect(screen.getByRole("button", { name: "Mine" })).toBeInTheDocument();

    rerender(panel());
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("makes the view's own name the control that applies it", () => {
    const handlers = renderPanel();

    // The row's primary action is the widest target on it and carries the
    // view's name — not a sixth button competing with Delete for attention.
    const apply = screen.getByRole("button", { name: "Mine" });
    expect(apply).toHaveAttribute("title", "Apply view");
    fireEvent.click(apply);

    expect(handlers.onApply).toHaveBeenCalledWith("Mine");
  });

  it("marks the default view", () => {
    renderPanel();

    expect(screen.getByText("Default")).toBeInTheDocument();
  });

  it("gives every row the same five controls, in the same order", () => {
    renderPanel();

    const order = ["rename", "moveUp", "moveDown", "default", "remove"];
    expect(controlKeysOfRow(0)).toEqual(order);
    expect(controlKeysOfRow(1)).toEqual(order);
  });

  it("disables the move controls at each end rather than dropping them", () => {
    renderPanel();

    // A control that vanishes on the last row makes every row jump as the list
    // is reordered, so the button stays and reports that it cannot run.
    expect(
      screen.getAllByRole("button", { name: /^Move view up: / })
    ).toHaveLength(2);
    expect(
      screen.getByRole("button", { name: "Move view up: Mine" })
    ).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Move view down: Team" })
    ).toBeDisabled();
  });

  it("reports the default control's own state", () => {
    renderPanel();

    const buttons = ["Mine", "Team"].map((view) =>
      screen.getByRole("button", { name: `Set as default: ${view}` })
    );
    expect(buttons[0]).toHaveAttribute("aria-pressed", "false");
    expect(buttons[1]).toHaveAttribute("aria-pressed", "true");
  });

  it("reports move, default and delete", () => {
    const handlers = renderPanel();

    fireEvent.click(
      screen.getByRole("button", { name: "Move view down: Mine" })
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Set as default: Mine" })
    );
    fireEvent.click(screen.getByRole("button", { name: "Delete view: Mine" }));

    expect(handlers.onMove).toHaveBeenCalledWith("Mine", 1);
    expect(handlers.onSetDefault).toHaveBeenCalledWith("Mine");
    expect(handlers.onRemove).toHaveBeenCalledWith("Mine");
  });

  it("withholds every control on a view this reader does not own", () => {
    renderPanel({
      views: [{ name: "Shared", search: "t.q=c", readOnly: true }],
    });

    for (const button of screen.getAllByRole("button")) {
      if (button.hasAttribute("data-control")) expect(button).toBeDisabled();
    }
  });

  it("renames in place, seeded with the current name", () => {
    const handlers = renderPanel();

    fireEvent.click(screen.getByRole("button", { name: "Rename view: Mine" }));
    const input = screen.getByRole("textbox", { name: "View name" });
    expect(input).toHaveValue("Mine");

    fireEvent.change(input, { target: { value: "Renamed" } });
    fireEvent.keyDown(input, { key: "Enter" });

    expect(handlers.onRename).toHaveBeenCalledWith("Mine", "Renamed");
  });

  it("abandons a rename on Escape without changing anything", () => {
    const handlers = renderPanel();

    fireEvent.click(screen.getByRole("button", { name: "Rename view: Mine" }));
    const input = screen.getByRole("textbox", { name: "View name" });
    fireEvent.change(input, { target: { value: "Nope" } });
    fireEvent.keyDown(input, { key: "Escape" });

    expect(handlers.onRename).not.toHaveBeenCalled();
    expect(screen.queryByRole("textbox")).toBeNull();
  });

  it("puts the host's note inside the card", () => {
    renderPanel({ footer: "Upgraded on load: Legacy view (v1)" });

    // Under the list and inside the surface — outside it the note reads as a
    // caption belonging to whatever comes next on the page.
    const panel = document.querySelector(
      '[data-adapttable-part="saved-views-panel"]'
    );
    expect(panel?.querySelector("footer")?.textContent).toBe(
      "Upgraded on load: Legacy view (v1)"
    );
  });

  it("hands every row the same layout", () => {
    const seen: Record<string, CSSProperties>[] = [];
    renderPanel({
      slots: {
        ...slots,
        Row: ({ name, layout, ...rest }) => {
          seen.push(layout);
          return <div {...rest}>{name}</div>;
        },
      },
    });

    // The row wraps and the cluster does not: a panel too narrow to hold the
    // name and the five icons on one line drops the whole cluster to the next
    // line intact, rather than breaking it into two ragged halves.
    expect(seen).toHaveLength(2);
    expect(seen[0]).toBe(seen[1]);
    const layout = seen[0]!;
    expect(layout.row).toMatchObject({ display: "flex", flexWrap: "wrap" });
    expect(layout.caption?.gap).toBeGreaterThan(0);
    expect(layout.controls).toMatchObject({ flex: "0 0 auto" });
    expect(layout.control).toMatchObject({ flex: "0 0 auto" });
  });

  it("gives a pointer a press area and leaves the button's size to the host, and a finger 44 px", () => {
    const seen: CSSProperties[] = [];
    const Row: SavedViewsPanelSlots["Row"] = ({ name, layout, controls }) => {
      seen.push(layout.control);
      return (
        <div>
          {name}
          {controls.map((control) => (
            <button
              key={control.key}
              type="button"
              aria-label={control.label}
              style={layout.control}
            >
              {control.icon}
            </button>
          ))}
        </div>
      );
    };
    renderPanel({ slots: { ...slots, Row } });
    expectPressArea(document.querySelector("button"));

    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: query === MOBILE_MEDIA_QUERY,
      media: query,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    }));
    renderPanel({ slots: { ...slots, Row } });
    expect(seen.at(-1)).toMatchObject({ minWidth: 44, minHeight: 44 });
  });

  it("says so when nothing has been saved", () => {
    renderPanel({ views: [] });

    expect(
      document.querySelectorAll('[data-adapttable-part="saved-view-row"]')
    ).toHaveLength(0);
    expect(screen.getAllByText("Saved views").length).toBeGreaterThan(1);
  });
});
