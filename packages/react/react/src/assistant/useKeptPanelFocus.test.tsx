/** Where the keyboard is once the control it pressed has left the panel. */
import { fireEvent, render, screen } from "@testing-library/react";
import { useRef } from "react";
import { describe, expect, it } from "vitest";

import { useKeptPanelFocus } from "./useKeptPanelFocus";

interface PanelState {
  /** The parts of the buttons drawn above the message box. */
  readonly buttons: readonly string[];
  /** The buttons that are switched off. */
  readonly off?: readonly string[];
  /** The message box rests while a turn runs. */
  readonly resting?: boolean;
}

function Panel({ buttons, off = [], resting = false }: PanelState) {
  const ref = useRef<HTMLDivElement | null>(null);
  const kept = useKeptPanelFocus(ref);
  return (
    <>
      <div ref={ref} {...kept}>
        {buttons.map((part, index) => (
          <button
            key={part + String(index)}
            type="button"
            data-adapttable-part={part}
            disabled={off.includes(part)}
          >
            {part}
          </button>
        ))}
        <textarea data-adapttable-part="assistant-input" disabled={resting} />
      </div>
      <button type="button">outside</button>
    </>
  );
}

const box = () => screen.getByRole("textbox");
const APPROVE = "agent-approval-approve";
const REVOKE = "assistant-always-allowed-revoke";
const UNDO = "assistant-receipt-undo-button";

describe("the focus of the assistant's panel", () => {
  it("goes to the message box when the pressed button leaves", () => {
    const { rerender } = render(<Panel buttons={[APPROVE]} />);
    screen.getByText(APPROVE).focus();
    rerender(<Panel buttons={[]} />);
    expect(box()).toHaveFocus();
  });

  it("waits for a message box that rests while the turn runs", () => {
    const { rerender } = render(<Panel buttons={[APPROVE]} />);
    screen.getByText(APPROVE).focus();
    rerender(<Panel buttons={[]} resting />);
    expect(document.body).toHaveFocus();
    rerender(<Panel buttons={[]} />);
    expect(box()).toHaveFocus();
  });

  it("goes on to the next of its kind, but never to another approval", () => {
    const { rerender } = render(<Panel buttons={[REVOKE, REVOKE]} />);
    const [, second] = screen.getAllByText(REVOKE);
    second!.focus();
    rerender(<Panel buttons={[REVOKE]} />);
    expect(screen.getByText(REVOKE)).toHaveFocus();

    rerender(<Panel buttons={[APPROVE, APPROVE]} />);
    screen.getAllByText(APPROVE)[1]!.focus();
    rerender(<Panel buttons={[APPROVE]} />);
    expect(box()).toHaveFocus();
  });

  it("leaves a button that was switched off", () => {
    const { rerender } = render(<Panel buttons={[UNDO]} />);
    screen.getByText(UNDO).focus();
    rerender(<Panel buttons={[UNDO]} off={[UNDO]} />);
    expect(box()).toHaveFocus();
  });

  it("leaves a reader who moved on, or who tapped, where they are", async () => {
    const { rerender } = render(<Panel buttons={[APPROVE]} />);
    screen.getByText(APPROVE).focus();
    screen.getByText("outside").focus();
    await Promise.resolve();
    rerender(<Panel buttons={[]} />);
    expect(screen.getByText("outside")).toHaveFocus();

    rerender(<Panel buttons={[APPROVE]} />);
    fireEvent.pointerDown(screen.getByText(APPROVE), { pointerType: "touch" });
    screen.getByText(APPROVE).focus();
    rerender(<Panel buttons={[]} />);
    expect(box()).not.toHaveFocus();
  });
});
