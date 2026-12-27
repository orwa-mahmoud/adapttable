/**
 * One key, one layer — and only a layer that is actually there.
 */
import { fireEvent, render } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import { useEscapeClose } from "./useEscapeClose";

function Overlay({
  onClose,
  ignoreWithin,
  innerHidden = false,
  open = true,
}: {
  readonly onClose: () => void;
  readonly ignoreWithin?: string;
  readonly innerHidden?: boolean;
  readonly open?: boolean;
}) {
  useEscapeClose(open, onClose, ignoreWithin ? { ignoreWithin } : {});
  return (
    <div data-testid="overlay">
      <span
        className="inner"
        // A kit that keeps its editor mounted after closing it.
        style={innerHidden ? { display: "none" } : undefined}
      >
        <input data-testid="inner-input" />
      </span>
      <button data-testid="outer" type="button">
        outer
      </button>
    </div>
  );
}

describe("who answers Escape", () => {
  it("closes from anywhere while nothing inside claims the key", () => {
    const onClose = vi.fn();
    render(<Overlay onClose={onClose} />);
    fireEvent.keyDown(document.body, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("leaves the key to a control inside that owns it", () => {
    const onClose = vi.fn();
    const { getByTestId } = render(
      <Overlay onClose={onClose} ignoreWithin=".inner" />
    );
    fireEvent.keyDown(getByTestId("inner-input"), { key: "Escape" });
    expect(onClose).not.toHaveBeenCalled();
  });

  it("still closes for a key pressed outside that control", () => {
    const onClose = vi.fn();
    const { getByTestId } = render(
      <Overlay onClose={onClose} ignoreWithin=".inner" />
    );
    fireEvent.keyDown(getByTestId("outer"), { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("takes the key back once that control is no longer on screen", () => {
    // The bug this pins: a kit that hides its editor rather than unmounting
    // it left focus inside the hidden thing, so every later Escape was eaten
    // by a control the reader had already dismissed — and the overlay around
    // it would not close.
    const onClose = vi.fn();
    const { getByTestId } = render(
      <Overlay onClose={onClose} ignoreWithin=".inner" innerHidden />
    );
    fireEvent.keyDown(getByTestId("inner-input"), { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["the list", '<ul role="listbox"><li tabindex="-1">a</li></ul>', "li"],
    [
      "a combobox that is open",
      '<input role="combobox" aria-expanded="true" />',
      "input",
    ],
    [
      "a field that names its open list",
      '<input aria-haspopup="listbox" data-expanded="true" />',
      "input",
    ],
  ])("leaves the key to a select's open list: %s", (_name, html, within) => {
    const onClose = vi.fn();
    const { getByTestId } = render(<Overlay onClose={onClose} />);
    const host = document.createElement("div");
    host.innerHTML = html;
    getByTestId("overlay").append(host);
    fireEvent.keyDown(host.querySelector(within)!, { key: "Escape" });
    expect(onClose).not.toHaveBeenCalled();
  });

  it("closes from a combobox whose list is shut", () => {
    const onClose = vi.fn();
    const { getByTestId } = render(<Overlay onClose={onClose} />);
    const field = document.createElement("input");
    field.setAttribute("role", "combobox");
    field.setAttribute("aria-expanded", "false");
    getByTestId("overlay").append(field);
    fireEvent.keyDown(field, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("keeps the key it answered from a dialog around the table", () => {
    const onClose = vi.fn();
    const around = vi.fn();
    const { container, getByTestId } = render(<Overlay onClose={onClose} />);
    container.addEventListener("keydown", around);
    fireEvent.keyDown(getByTestId("outer"), { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(around).not.toHaveBeenCalled();
  });

  it("binds nothing while the overlay is closed", () => {
    const onClose = vi.fn();
    render(<Overlay onClose={onClose} open={false} />);
    fireEvent.keyDown(document.body, { key: "Escape" });
    expect(onClose).not.toHaveBeenCalled();
  });

  it("leaves Escape to an input method that composes a word", () => {
    const onClose = vi.fn();
    render(<Overlay onClose={onClose} />);
    fireEvent.keyDown(document.body, { key: "Escape", isComposing: true });
    expect(onClose).not.toHaveBeenCalled();
  });

  it("ignores every other key", () => {
    const onClose = vi.fn();
    render(<Overlay onClose={onClose} />);
    fireEvent.keyDown(document.body, { key: "Enter" });
    fireEvent.keyDown(document.body, { key: "a" });
    expect(onClose).not.toHaveBeenCalled();
  });

  it("stops listening once it closes", () => {
    const onClose = vi.fn();
    function Host() {
      const [open, setOpen] = useState(true);
      return (
        <>
          <Overlay
            open={open}
            onClose={() => {
              onClose();
              setOpen(false);
            }}
          />
          <button type="button" onClick={() => setOpen(false)}>
            shut
          </button>
        </>
      );
    }
    render(<Host />);
    fireEvent.keyDown(document.body, { key: "Escape" });
    fireEvent.keyDown(document.body, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
