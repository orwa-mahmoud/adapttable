/** The command palette's search box and rows, as both Bootstrap kits draw them. */
import { signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { expect, it, vi } from "vitest";

import {
  ADAPTTABLE_PALETTE_OPEN,
  type PaletteOpenState,
} from "../actions/paletteState";
import {
  AdaptBootstrapCommandInput,
  AdaptBootstrapCommandItem,
  AdaptBootstrapCommandPaletteButton,
} from "./commandControls";

it("hands the palette its box, and each key typed in it", async () => {
  const inputProps = {
    value: "so",
    onChange: vi.fn(),
    onKeyDown: vi.fn(),
    ref: vi.fn(),
    "aria-controls": "commands",
    "aria-activedescendant": "sort",
    "aria-label": "Search commands",
    placeholder: "Type a command",
  };
  const fixture = TestBed.createComponent(AdaptBootstrapCommandInput);
  fixture.componentRef.setInput("props", { inputProps });
  await fixture.whenStable();
  const box = (fixture.nativeElement as HTMLElement).querySelector("input")!;
  expect(inputProps.ref).toHaveBeenCalledWith(box);
  expect(box.value).toBe("so");
  expect(box.getAttribute("aria-label")).toBe("Search commands");
  expect(box.getAttribute("aria-controls")).toBe("commands");
  expect(box.getAttribute("aria-activedescendant")).toBe("sort");
  box.value = "sort";
  box.dispatchEvent(new Event("input"));
  expect(inputProps.onChange).toHaveBeenCalledExactlyOnceWith("sort");
  box.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown" }));
  expect(inputProps.onKeyDown).toHaveBeenCalledOnce();
});

it("marks the highlighted command, and runs it on a press", async () => {
  const itemProps = {
    id: "sort",
    "aria-selected": true,
    "aria-disabled": undefined,
    onClick: vi.fn(),
    onMouseEnter: vi.fn(),
  };
  const fixture = TestBed.createComponent(AdaptBootstrapCommandItem);
  fixture.componentRef.setInput("props", {
    command: { label: "Sort by name" },
    active: true,
    itemProps,
  });
  await fixture.whenStable();
  const row = (fixture.nativeElement as HTMLElement).querySelector("button")!;
  expect(row.id).toBe("sort");
  expect(row.textContent.trim()).toBe("Sort by name");
  expect(row.classList).toContain("active");
  expect(row.getAttribute("aria-selected")).toBe("true");
  row.dispatchEvent(new MouseEvent("mouseenter"));
  row.click();
  expect(itemProps.onMouseEnter).toHaveBeenCalledOnce();
  expect(itemProps.onClick).toHaveBeenCalledOnce();

  fixture.componentRef.setInput("props", {
    command: { label: "Sort by name", disabled: true },
    active: false,
    itemProps: { ...itemProps, "aria-disabled": true },
  });
  await fixture.whenStable();
  expect(row.disabled).toBe(true);
  expect(row.classList).not.toContain("active");
});

it("opens the palette from the toolbar, once a table has one", async () => {
  const setOpen = vi.fn();
  const palette = signal<PaletteOpenState | null>(null);
  TestBed.configureTestingModule({
    providers: [{ provide: ADAPTTABLE_PALETTE_OPEN, useValue: palette }],
  });
  const fixture = TestBed.createComponent(AdaptBootstrapCommandPaletteButton);
  fixture.componentRef.setInput("props", {
    labels: { commandPalette: "Commands" },
  });
  await fixture.whenStable();
  const button = () =>
    (fixture.nativeElement as HTMLElement).querySelector("button");
  expect(button()).toBeNull();

  palette.set({ open: false, setOpen });
  await fixture.whenStable();
  expect(button()?.textContent.trim()).toBe("Commands");
  expect(button()?.getAttribute("aria-expanded")).toBe("false");
  button()!.click();
  expect(setOpen).toHaveBeenCalledExactlyOnceWith(true);
});
