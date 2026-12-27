import { fireEvent, screen } from "@testing-library/react";

/**
 * Pick an entry of one of antd's selects, as a reader does.
 *
 * @param name - The select's name.
 * @param option - The entry's caption.
 */
export function chooseOption(name: string, option: string): void {
  fireEvent.mouseDown(screen.getByRole("combobox", { name }));
  const entries = [
    ...document.querySelectorAll<HTMLElement>(".ant-select-item-option"),
  ].filter((entry) => entry.title === option);
  fireEvent.click(entries.at(-1)!);
}
