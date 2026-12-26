import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { createPivotField } from "./pivotField";

const Field = createPivotField(
  ({ label, children, ...rest }) => (
    <div {...rest}>
      <span>{label}</span>
      {children}
    </div>
  ),
  (props) => <button type="button" {...props} />
);

const labels = {
  moveUpLabel: "Move up",
  moveDownLabel: "Move down",
  removeLabel: "Remove",
  "data-adapttable-part": "pivot-field",
} as const;

describe("createPivotField", () => {
  it("names each button by its field and runs that button's own action", () => {
    const onMoveUp = vi.fn();
    const onMoveDown = vi.fn();
    const onRemove = vi.fn();
    const { container } = render(
      <Field
        {...labels}
        label="Region"
        onMoveUp={onMoveUp}
        onMoveDown={onMoveDown}
        onRemove={onRemove}
        aggregation={<b>sum</b>}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "Move up: Region" }));
    expect(onMoveUp).toHaveBeenCalledTimes(1);
    expect(onMoveDown).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Move down: Region" }));
    expect(onMoveDown).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "Remove: Region" }));
    expect(onRemove).toHaveBeenCalledTimes(1);
    expect(
      container.querySelector('[data-adapttable-part="pivot-field"]')
    ).toHaveTextContent("Regionsum↑↓✕");
  });

  it("disables the move that has nowhere to go, never the removal", () => {
    render(<Field {...labels} label="Region" onRemove={vi.fn()} />);
    expect(
      screen.getByRole("button", { name: "Move up: Region" })
    ).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Move down: Region" })
    ).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Remove: Region" })
    ).toBeEnabled();
  });
});
