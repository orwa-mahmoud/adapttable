import { defaultFilterRegistry, type ExtraFilters } from "@adapttable/core";
import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
} from "@testing-library/react";
import { useRef, useState } from "react";
import { describe, expect, it, vi } from "vitest";

import type { FilterFormSource } from "./filterForm";
import {
  bindHeaderFilterDismiss,
  headerFilterFieldIsComplete,
  HeaderFilterOpenProvider,
  useHeaderFilterOverlay,
  usePointerDismiss,
} from "./headerFilterOverlay";

describe("headerFilterFieldIsComplete", () => {
  it("treats a text operator with no term as incomplete", () => {
    expect(
      headerFilterFieldIsComplete(
        { key: "name", type: "text" },
        { nameOp: "eq" }
      )
    ).toBe(false);
  });

  it("does not treat a typed text term as complete — the operator is still open", () => {
    expect(
      headerFilterFieldIsComplete(
        { key: "name", type: "text" },
        { name: "Ada", nameOp: "contains" }
      )
    ).toBe(false);
  });

  it("treats empty/notEmpty as complete once the operator is stored", () => {
    expect(
      headerFilterFieldIsComplete(
        { key: "name", type: "text" },
        { nameOp: "empty" }
      )
    ).toBe(true);
  });

  it("treats a select/boolean value as complete and a blank as not", () => {
    expect(
      headerFilterFieldIsComplete(
        { key: "status", type: "select" },
        { status: "Active" }
      )
    ).toBe(true);
    expect(
      headerFilterFieldIsComplete({ key: "status", type: "select" }, {})
    ).toBe(false);
    expect(
      headerFilterFieldIsComplete(
        { key: "remote", type: "boolean" },
        { remote: "true" }
      )
    ).toBe(true);
  });

  it("never auto-completes multi-select, checklist, or a number range", () => {
    expect(
      headerFilterFieldIsComplete(
        { key: "tags", type: "multiSelect" },
        { tags: ["a"] }
      )
    ).toBe(false);
    expect(
      headerFilterFieldIsComplete(
        { key: "skills", type: "checklist" },
        { skills: ["a"] }
      )
    ).toBe(false);
    expect(
      headerFilterFieldIsComplete(
        { key: "age", type: "numberRange" },
        { ageOp: "gte", ageMin: "30" }
      )
    ).toBe(false);
  });

  it("never auto-completes an unknown widget kind", () => {
    expect(
      headerFilterFieldIsComplete({ key: "x", type: "custom" }, { x: "1" })
    ).toBe(false);
  });

  it("treats a valueless date-range operator as complete", () => {
    expect(
      headerFilterFieldIsComplete(
        { key: "hired", type: "dateRange" },
        { hiredOp: "empty" }
      )
    ).toBe(true);
    expect(
      headerFilterFieldIsComplete(
        { key: "hired", type: "dateRange" },
        { hiredOp: "gte" }
      )
    ).toBe(false);
  });
});

describe("bindHeaderFilterDismiss", () => {
  const sourceOf = (extra: ExtraFilters): FilterFormSource<{ id: string }> => ({
    extra,
    setExtra: (key, value) => {
      extra[key] = value;
    },
    setExtras: (patch) => {
      Object.assign(extra, patch);
    },
  });

  it("does not dismiss when closeOnSelect is off", () => {
    const dismiss = vi.fn();
    const extra: ExtraFilters = {};
    const bound = bindHeaderFilterDismiss(sourceOf(extra), {
      def: { key: "status", type: "select" },
      dismiss,
    });
    bound.setExtra("status", "Active");
    expect(dismiss).not.toHaveBeenCalled();
  });

  it("dismisses a complete select write when closeOnSelect is on", async () => {
    const dismiss = vi.fn();
    const extra: ExtraFilters = {};
    const bound = bindHeaderFilterDismiss(sourceOf(extra), {
      def: { key: "status", type: "select" },
      closeOnSelect: true,
      dismiss,
    });
    bound.setExtra("status", "Active");
    await Promise.resolve();
    expect(dismiss).toHaveBeenCalledTimes(1);
  });

  it("does not dismiss an operator-only range write", async () => {
    const dismiss = vi.fn();
    const extra: ExtraFilters = {};
    const bound = bindHeaderFilterDismiss(sourceOf(extra), {
      def: { key: "age", type: "numberRange" },
      closeOnSelect: true,
      dismiss,
    });
    bound.setExtras({ ageOp: "gte" });
    await Promise.resolve();
    expect(dismiss).not.toHaveBeenCalled();
  });

  it("dismisses a valueless text operator when closeOnSelect is on", async () => {
    const dismiss = vi.fn();
    const extra: ExtraFilters = {};
    const bound = bindHeaderFilterDismiss(sourceOf(extra), {
      def: { key: "name", type: "text" },
      closeOnSelect: true,
      dismiss,
    });
    bound.setExtra("nameOp", "empty");
    await Promise.resolve();
    expect(dismiss).toHaveBeenCalledTimes(1);
  });

  it("does not dismiss a typed text term even when closeOnSelect is on", async () => {
    const dismiss = vi.fn();
    const extra: ExtraFilters = {};
    const bound = bindHeaderFilterDismiss(sourceOf(extra), {
      def: { key: "name", type: "text" },
      closeOnSelect: true,
      dismiss,
    });
    bound.setExtras({ name: "Ada", nameOp: "contains" });
    await Promise.resolve();
    expect(dismiss).not.toHaveBeenCalled();
  });
});

describe("usePointerDismiss", () => {
  const flushArm = async (): Promise<void> => {
    await act(async () => {
      await Promise.resolve();
    });
  };

  it("closes on an outside press and ignores a nested overlay", async () => {
    const dismiss = vi.fn();
    function Probe({ open }: Readonly<{ open: boolean }>) {
      usePointerDismiss(open, dismiss, "[data-session],[data-nested]");
      return (
        <div>
          <div data-session="1">inside</div>
          <div data-nested="1">nested</div>
        </div>
      );
    }
    const { rerender } = render(<Probe open />);
    await flushArm();
    fireEvent.mouseDown(screen.getByText("inside"));
    fireEvent.mouseDown(screen.getByText("nested"));
    expect(dismiss).not.toHaveBeenCalled();
    fireEvent.mouseDown(document.body);
    expect(dismiss).toHaveBeenCalledTimes(1);
    rerender(<Probe open={false} />);
    dismiss.mockClear();
    fireEvent.mouseDown(document.body);
    expect(dismiss).not.toHaveBeenCalled();
  });

  it("treats a focused native select as inside", async () => {
    const dismiss = vi.fn();
    function Probe() {
      usePointerDismiss(true, dismiss, "[data-session]");
      return (
        <select data-session="1" aria-label="inside">
          <option>a</option>
        </select>
      );
    }
    render(<Probe />);
    await flushArm();
    act(() => screen.getByRole("combobox", { name: "inside" }).focus());
    fireEvent.mouseDown(document.body);
    expect(dismiss).not.toHaveBeenCalled();
  });

  it("closes on Escape", () => {
    const dismiss = vi.fn();
    function Probe() {
      usePointerDismiss(true, dismiss, "[data-session]");
      return <div data-session="1">inside</div>;
    }
    render(<Probe />);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(dismiss).toHaveBeenCalledTimes(1);
  });

  it("counts the trigger as inside and hands focus back after Escape", async () => {
    const dismiss = vi.fn();
    function Probe() {
      const trigger = useRef<HTMLButtonElement>(null);
      usePointerDismiss(true, dismiss, "[data-session]", {
        contains: (node) => trigger.current?.contains(node) === true,
        nestedSelector: '[role="listbox"]',
        afterEscape: () => trigger.current?.focus(),
      });
      return (
        <>
          <button ref={trigger}>trigger</button>
          <ul role="listbox" aria-label="nested">
            <li>a</li>
          </ul>
        </>
      );
    }
    render(<Probe />);
    await flushArm();
    fireEvent.mouseDown(screen.getByRole("button", { name: "trigger" }));
    fireEvent.keyDown(screen.getByRole("listbox"), { key: "Escape" });
    expect(dismiss).not.toHaveBeenCalled();
    fireEvent.keyDown(document.body, { key: "Escape" });
    expect(dismiss).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "trigger" })).toHaveFocus();
  });
});

describe("usePointerDismiss around an open list", () => {
  it("leaves Escape to a list that is gone by the time the document hears it", () => {
    const dismiss = vi.fn();
    function Probe() {
      const [open, setOpen] = useState(true);
      usePointerDismiss(true, dismiss, "[data-session]");
      return (
        <div data-session="1">
          <input
            aria-label="field"
            role="combobox"
            aria-controls="choices"
            aria-expanded={open}
            onKeyDown={(event) => {
              if (event.key === "Escape") setOpen(false);
            }}
          />
        </div>
      );
    }
    render(<Probe />);
    const field = screen.getByRole("combobox", { name: "field" });
    fireEvent.keyDown(field, { key: "Escape" });
    expect(field).toHaveAttribute("aria-expanded", "false");
    expect(dismiss).not.toHaveBeenCalled();
    fireEvent.keyDown(field, { key: "Escape" });
    expect(dismiss).toHaveBeenCalledTimes(1);
  });
});

describe("useHeaderFilterOverlay", () => {
  const extra: ExtraFilters = {};
  const source: FilterFormSource<{ id: string }> = {
    extra,
    setExtra: () => undefined,
    setExtras: () => undefined,
  };

  it("stays closed until setOpen and does not pointer-dismiss when asked not to", () => {
    const { result } = renderHook(() =>
      useHeaderFilterOverlay(
        {
          source,
          def: { key: "name", type: "text" },
        },
        { pointerDismiss: false }
      )
    );
    expect(result.current.open).toBe(false);
    act(() => result.current.setOpen(true));
    expect(result.current.open).toBe(true);
    fireEvent.mouseDown(document.body);
    expect(result.current.open).toBe(true);
    expect(result.current.resetKey).toBe(0);
  });

  it("dismisses a real outside press when pointer-dismiss is on", async () => {
    const { result } = renderHook(() =>
      useHeaderFilterOverlay(
        {
          source,
          def: { key: "name", type: "text" },
        },
        { nestedSelector: "[data-nested]" }
      )
    );
    act(() => result.current.setOpen(true));
    await act(async () => {
      await Promise.resolve();
    });
    fireEvent.mouseDown(document.body);
    expect(result.current.open).toBe(false);
    expect(result.current.resetKey).toBeGreaterThan(0);
  });

  it("binds a custom registry and remounts after a finished write", async () => {
    const extra: ExtraFilters = {};
    const source: FilterFormSource<{ id: string }> = {
      extra,
      setExtra: (key, value) => {
        extra[key] = value;
      },
      setExtras: (patch) => {
        Object.assign(extra, patch);
      },
    };
    const { result } = renderHook(() =>
      useHeaderFilterOverlay(
        {
          source,
          def: { key: "status", type: "select" },
          closeOnSelect: true,
          registry: defaultFilterRegistry,
        },
        { pointerDismiss: false }
      )
    );
    act(() => result.current.setOpen(true));
    act(() => result.current.source.setExtra("status", "Active"));
    await act(async () => {
      await Promise.resolve();
    });
    expect(result.current.open).toBe(false);
    expect(result.current.resetKey).toBeGreaterThan(0);
  });

  function Funnel({ name }: Readonly<{ name: string }>) {
    const trigger = useRef<HTMLButtonElement>(null);
    const { open, setOpen, sessionProps, resetKey } = useHeaderFilterOverlay(
      { source, def: { key: "name", type: "text" } },
      { afterEscape: () => trigger.current?.focus() }
    );
    // Keyed as a kit is that draws its overlay anew on closing.
    return (
      <div key={resetKey} {...sessionProps}>
        <button ref={trigger} onClick={() => setOpen(!open)}>
          {name}
        </button>
        {open ? <input aria-label={`${name} field`} /> : null}
      </div>
    );
  }

  it("hands focus to the button once Escape has closed the overlay", () => {
    render(<Funnel name="funnel" />);
    fireEvent.click(screen.getByRole("button", { name: "funnel" }));
    const field = screen.getByRole("textbox", { name: "funnel field" });
    act(() => field.focus());
    fireEvent.keyDown(field, { key: "Escape", isComposing: true });
    expect(field).toHaveFocus();
    fireEvent.keyDown(field, { key: "Escape" });
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.getByRole("button", { name: "funnel" })).toHaveFocus();
  });

  it("hands focus to the header it was in when the header is drawn twice", () => {
    render(
      <HeaderFilterOpenProvider>
        <Funnel name="first" />
        <Funnel name="second" />
      </HeaderFilterOpenProvider>
    );
    fireEvent.click(screen.getByRole("button", { name: "first" }));
    const field = screen.getByRole("textbox", { name: "first field" });
    act(() => field.focus());
    fireEvent.keyDown(field, { key: "Escape" });
    expect(screen.getByRole("button", { name: "first" })).toHaveFocus();
  });

  it("tells an Escape to the table whose overlay it closed, not to the next one", async () => {
    render(
      <>
        <HeaderFilterOpenProvider>
          <Funnel name="here" />
        </HeaderFilterOpenProvider>
        <HeaderFilterOpenProvider>
          <Funnel name="there" />
        </HeaderFilterOpenProvider>
        <input aria-label="elsewhere" />
      </>
    );
    fireEvent.click(screen.getByRole("button", { name: "here" }));
    fireEvent.click(screen.getByRole("button", { name: "there" }));
    await act(async () => {
      await Promise.resolve();
    });
    fireEvent.keyDown(document.body, { key: "Escape" });
    expect(screen.queryByRole("textbox", { name: "there field" })).toBeNull();
    expect(screen.getByRole("textbox", { name: "here field" })).toBeVisible();
    expect(screen.getByRole("button", { name: "there" })).toHaveFocus();

    // A press on the page closes the other one and keeps the focus it took.
    const elsewhere = screen.getByRole("textbox", { name: "elsewhere" });
    act(() => elsewhere.focus());
    fireEvent.mouseDown(elsewhere);
    expect(screen.queryByRole("textbox", { name: "here field" })).toBeNull();
    expect(elsewhere).toHaveFocus();
  });

  it("closes on a press on another table's button, and on no copy of its own", async () => {
    /** Keeps its press from the page, as a button in a sorting header does. */
    function Header({ name }: Readonly<{ name: string }>) {
      const { open, setOpen, sessionProps } = useHeaderFilterOverlay({
        source,
        def: { key: "name", type: "text" },
      });
      return (
        <div {...sessionProps}>
          <button
            onMouseDown={(event) => event.stopPropagation()}
            onClick={() => setOpen(!open)}
          >
            {name}
          </button>
          {open ? <input aria-label={`${name} field`} /> : null}
        </div>
      );
    }
    render(
      <>
        <HeaderFilterOpenProvider>
          <Header name="here" />
          <Header name="copy" />
        </HeaderFilterOpenProvider>
        <HeaderFilterOpenProvider>
          <Header name="there" />
        </HeaderFilterOpenProvider>
      </>
    );
    const field = (name: string) =>
      screen.queryByRole("textbox", { name: `${name} field` });
    fireEvent.click(screen.getByRole("button", { name: "here" }));
    await act(async () => {
      await Promise.resolve();
    });
    fireEvent.mouseDown(field("copy")!);
    fireEvent.mouseDown(field("here")!);
    expect(field("here")).toBeVisible();
    expect(field("copy")).toBeVisible();

    const there = screen.getByRole("button", { name: "there" });
    fireEvent.mouseDown(there);
    fireEvent.click(there);
    expect(field("here")).toBeNull();
    expect(field("copy")).toBeNull();
    expect(field("there")).toBeVisible();
  });

  it("leaves focus in a field of the page outside the overlay", () => {
    render(
      <>
        <Funnel name="funnel" />
        <input aria-label="elsewhere" />
      </>
    );
    fireEvent.click(screen.getByRole("button", { name: "funnel" }));
    const elsewhere = screen.getByRole("textbox", { name: "elsewhere" });
    act(() => elsewhere.focus());
    fireEvent.keyDown(elsewhere, { key: "Escape" });
    expect(screen.queryByRole("textbox", { name: "funnel field" })).toBeNull();
    expect(elsewhere).toHaveFocus();
  });

  it("keeps the overlay open across a remount when a host is present", () => {
    function Probe({ nonce }: { nonce: number }) {
      const overlay = useHeaderFilterOverlay(
        {
          source,
          def: { key: "name", type: "text" },
        },
        { pointerDismiss: false }
      );
      return (
        <button
          type="button"
          data-testid="probe"
          data-nonce={nonce}
          data-open={overlay.open ? "1" : "0"}
          onClick={() => overlay.setOpen(true)}
        >
          open
        </button>
      );
    }
    function Host() {
      const [nonce, setNonce] = useState(0);
      return (
        <HeaderFilterOpenProvider>
          <Probe key={nonce} nonce={nonce} />
          <button type="button" onClick={() => setNonce((n) => n + 1)}>
            remount
          </button>
        </HeaderFilterOpenProvider>
      );
    }
    render(<Host />);
    fireEvent.click(screen.getByTestId("probe"));
    expect(screen.getByTestId("probe")).toHaveAttribute("data-open", "1");
    fireEvent.click(screen.getByText("remount"));
    expect(screen.getByTestId("probe")).toHaveAttribute("data-open", "1");
    expect(screen.getByTestId("probe")).toHaveAttribute("data-nonce", "1");
  });

  it("does not treat a cloned header's overlay as an outside press", async () => {
    function Probe({ name }: { name: string }) {
      const overlay = useHeaderFilterOverlay({
        source,
        def: { key: "name", type: "text" },
      });
      return (
        <div {...overlay.sessionProps} data-testid={name}>
          <button type="button" onClick={() => overlay.setOpen(true)}>
            open {name}
          </button>
          {overlay.open ? <span data-testid={`${name}-open`} /> : null}
        </div>
      );
    }
    render(
      <HeaderFilterOpenProvider>
        <Probe name="left" />
        <Probe name="right" />
      </HeaderFilterOpenProvider>
    );
    fireEvent.click(screen.getByText("open left"));
    await act(async () => {
      await Promise.resolve();
    });
    fireEvent.mouseDown(screen.getByTestId("right"));
    expect(screen.getByTestId("left-open")).toBeInTheDocument();
    expect(screen.getByTestId("right-open")).toBeInTheDocument();
    fireEvent.mouseDown(document.body);
    expect(screen.queryByTestId("left-open")).toBeNull();
  });
});
