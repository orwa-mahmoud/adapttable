import { DropdownMenu, Theme } from "@radix-ui/themes";
import { createEvent, fireEvent, render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import { pointerWhileOpen } from "./keepTakenFocus";

it("a menu that is closing no longer follows the pointer", () => {
  // Drawn open: a closing menu stays on the page while it fades out.
  const menu = (open: boolean) => (
    <Theme>
      <DropdownMenu.Root open>
        <DropdownMenu.Trigger>
          <button type="button">Row actions</button>
        </DropdownMenu.Trigger>
        <DropdownMenu.Content>
          <DropdownMenu.Item {...pointerWhileOpen(open)}>
            Edit
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Root>
      <input aria-label="Reason" />
    </Theme>
  );
  const { rerender } = render(menu(true));
  const entry = screen.getByRole("menuitem", { name: "Edit" });
  const cross = () => {
    const move = createEvent.pointerMove(entry, { pointerType: "mouse" });
    Object.defineProperty(move, "pointerType", { value: "mouse" });
    fireEvent(entry, move);
  };
  cross();
  expect(document.activeElement).toBe(entry);

  rerender(menu(false));
  entry.blur();
  cross();
  expect(document.activeElement).not.toBe(entry);
});
