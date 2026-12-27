import { act, fireEvent, render, screen } from "@testing-library/react";
import { type ReactElement, useState } from "react";
import { describe, expect, it } from "vitest";

import { keepFocusNear } from "./keepFocusNear";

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
