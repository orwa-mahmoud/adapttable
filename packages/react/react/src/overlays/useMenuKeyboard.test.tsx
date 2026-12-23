import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import { useMenuKeyboard } from "./useMenuKeyboard";

function Menu({ onClose }: Readonly<{ onClose: () => void }>) {
  const { ref, onKeyDown } = useMenuKeyboard(onClose);
  return (
    <div ref={ref} role="menu" tabIndex={-1} onKeyDown={onKeyDown}>
      <button type="button" role="menuitem" disabled>
        Locked
      </button>
      <button type="button" role="menuitem">
        Copy
      </button>
      <button type="button" role="menuitem">
        Pin
      </button>
      <div role="menuitem" tabIndex={-1} aria-disabled="true">
        Blocked
      </div>
      <button type="button" role="menuitem">
        Delete
      </button>
    </div>
  );
}

const press = (key: string) =>
  fireEvent.keyDown(document.activeElement!, { key });

it("enters on the first enabled entry and walks only enabled ones", () => {
  render(<Menu onClose={vi.fn()} />);
  expect(screen.getByText("Copy")).toHaveFocus();
  for (const [key, entry] of [
    ["ArrowDown", "Pin"],
    ["ArrowDown", "Delete"],
    ["ArrowDown", "Copy"],
    ["ArrowUp", "Delete"],
    ["Home", "Copy"],
    ["End", "Delete"],
    ["a", "Delete"],
  ] as const) {
    press(key);
    expect(screen.getByText(entry)).toHaveFocus();
  }
});

it("closes on Escape and keeps the key from what is behind the menu", () => {
  const onClose = vi.fn();
  const behind = vi.fn();
  render(
    // A page that answers Escape itself.
    <div role="presentation" onKeyDown={behind}>
      <Menu onClose={onClose} />
    </div>
  );
  press("Escape");
  expect(onClose).toHaveBeenCalledOnce();
  expect(behind).not.toHaveBeenCalled();
});

it("keeps focus where the reader is when the menu draws again", () => {
  const { rerender } = render(<Menu onClose={vi.fn()} />);
  press("End");
  rerender(<Menu onClose={vi.fn()} />);
  expect(screen.getByText("Delete")).toHaveFocus();
});

it("closes on Tab, which leaves the menu", () => {
  const onClose = vi.fn();
  render(<Menu onClose={onClose} />);
  press("Tab");
  expect(onClose).toHaveBeenCalledOnce();
});

function LockedMenu({ onClose }: Readonly<{ onClose: () => void }>) {
  const { ref, onKeyDown } = useMenuKeyboard(onClose);
  return (
    <div ref={ref} role="menu" tabIndex={-1} onKeyDown={onKeyDown}>
      <button type="button" role="menuitem" disabled>
        Locked
      </button>
    </div>
  );
}

it("takes focus itself when every entry is disabled, so Escape still closes it", () => {
  const onClose = vi.fn();
  render(<LockedMenu onClose={onClose} />);
  expect(screen.getByRole("menu")).toHaveFocus();
  press("Escape");
  expect(onClose).toHaveBeenCalledOnce();
});
