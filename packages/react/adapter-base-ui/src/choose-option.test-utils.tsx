import { fireEvent, screen } from "@testing-library/react";

/**
 * Pick an entry of one of Base UI's selects, as a reader does.
 *
 * @param name - The select's name.
 * @param option - The entry's caption.
 */
export function chooseOption(name: string, option: string): void {
  const trigger = screen.getByRole("combobox", { name });
  fireEvent.pointerDown(trigger);
  fireEvent.click(trigger);
  const entry = screen.getByRole("option", { name: option });
  fireEvent.pointerDown(entry);
  fireEvent.click(entry);
}
