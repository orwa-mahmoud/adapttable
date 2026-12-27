import { fireEvent, screen, within } from "@testing-library/react";

/**
 * Pick an entry of one of Chakra's native selects, as a reader does.
 *
 * @param name - The select's name.
 * @param option - The entry's caption.
 */
export function chooseOption(name: string, option: string): void {
  const select = screen.getByRole("combobox", { name });
  const entry = within(select).getByRole<HTMLOptionElement>("option", {
    name: option,
  });
  fireEvent.change(select, { target: { value: entry.value } });
}
