import { Theme } from "@radix-ui/themes";
import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import { TextInput } from "./kitPrimitives";

it("hands its input over once, however often it redraws", () => {
  const elementRef = vi.fn((node: HTMLElement | null) => node?.focus());
  const page = (value: string) => (
    <Theme>
      <button type="button">Elsewhere</button>
      <TextInput
        aria-label="Find"
        value={value}
        onValueChange={() => undefined}
        elementRef={elementRef}
      />
    </Theme>
  );
  const view = render(page("a"));
  const field = screen.getByRole("textbox", { name: "Find" });
  expect(field).toHaveFocus();

  screen.getByRole("button", { name: "Elsewhere" }).focus();
  view.rerender(page("ad"));
  expect(field).toHaveValue("ad");
  expect(screen.getByRole("button", { name: "Elsewhere" })).toHaveFocus();
  expect(elementRef).toHaveBeenCalledExactlyOnceWith(field);

  view.unmount();
  expect(elementRef).toHaveBeenLastCalledWith(null);
});
