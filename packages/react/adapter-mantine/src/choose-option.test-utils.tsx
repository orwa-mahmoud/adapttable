import { fireEvent, screen } from "@testing-library/react";

/**
 * Pick an entry of one of Mantine's selects, as a reader does.
 *
 * @param name - The select's name.
 * @param option - The entry's caption.
 */
export function chooseOption(name: string, option: string): void {
  fireEvent.click(screen.getByRole("combobox", { name }));
  fireEvent.click(screen.getByRole("option", { name: option }));
}
