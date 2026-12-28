import { act, fireEvent, render, screen } from "@testing-library/react";
import { type ReactElement, useState } from "react";
import { describe, expect, it } from "vitest";

import {
  keepFocusAround,
  keepFocusNear,
  keepFocusOnRedrawn,
} from "./keepFocusNear";

function Table(): ReactElement {
  const [chips, setChips] = useState(["Ada", "Bea", "Cleo"]);
  return (
    <div data-adapttable-part="root">
      <button type="button">Filters</button>
      {chips.length > 0 && (
        <div data-adapttable-part="chips">
          {chips.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => {
                keepFocusNear("chips");
                setChips(chips.filter((other) => other !== chip));
              }}
            >
              {chip}
            </button>
          ))}
        </div>
      )}
      <button type="button">Next page</button>
    </div>
  );
}

const button = (name: string) => screen.getByRole("button", { name });

async function press(name: string): Promise<void> {
  button(name).focus();
  fireEvent.click(button(name));
  await act(
    () =>
      new Promise((resolve) => {
        requestAnimationFrame(() => {
          resolve(undefined);
        });
      })
  );
}

describe("keepFocusNear", () => {
  it("goes to the next control, then back, then out of the group", async () => {
    render(<Table />);
    await press("Bea");
    expect(button("Cleo")).toHaveFocus();
    await press("Cleo");
    expect(button("Ada")).toHaveFocus();
    await press("Ada");
    expect(button("Filters")).toHaveFocus();
  });

  it("leaves focus that went elsewhere where it is", async () => {
    render(<Table />);
    button("Ada").focus();
    fireEvent.click(button("Ada"));
    button("Next page").focus();
    await act(
      () =>
        new Promise((resolve) => {
          requestAnimationFrame(() => {
            resolve(undefined);
          });
        })
    );
    expect(button("Next page")).toHaveFocus();
  });
});

describe("keepFocusAround", () => {
  it("goes to the control after the pressed one in the panel", async () => {
    function Panel() {
      const [on, setOn] = useState(true);
      return (
        <dialog open>
          <button type="button">Filters</button>
          {on && (
            <button
              type="button"
              onClick={() => {
                keepFocusAround();
                setOn(false);
              }}
            >
              Clear all
            </button>
          )}
          <button type="button">Person</button>
        </dialog>
      );
    }
    render(<Panel />);
    await press("Clear all");
    expect(button("Person")).toHaveFocus();
  });
});

describe("keepFocusOnRedrawn", () => {
  it("finds the control again when the kit draws it anew", async () => {
    function Pins() {
      const [pinned, setPinned] = useState(false);
      const pin = (name: string, key: string) => (
        <button
          key={key}
          type="button"
          data-adapttable-part="pin"
          onClick={() => {
            keepFocusOnRedrawn("pin");
            setPinned(true);
          }}
        >
          {name}
        </button>
      );
      return (
        <div data-adapttable-part="root">
          {pin("Team", "team")}
          {pin(pinned ? "Unpin" : "Pin", pinned ? "after" : "before")}
        </div>
      );
    }
    render(<Pins />);
    await press("Pin");
    expect(button("Unpin")).toHaveFocus();
  });
});
