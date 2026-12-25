import { describe, expect, it, vi } from "vitest";

import { commitOrCancelKeys } from "./composition";

describe("the keys of a one-line field", () => {
  const field = () => {
    const onCommit = vi.fn();
    const onCancel = vi.fn();
    return {
      onCommit,
      onCancel,
      press: commitOrCancelKeys(onCommit, onCancel),
    };
  };

  it("commit on Enter, cancel on Escape and type on every other key", () => {
    const { onCommit, onCancel, press } = field();
    press({ key: "a" });
    expect(onCommit).not.toHaveBeenCalled();
    expect(onCancel).not.toHaveBeenCalled();
    press({ key: "Enter" });
    expect(onCommit).toHaveBeenCalledOnce();
    press({ key: "Escape" });
    expect(onCancel).toHaveBeenCalledOnce();
    expect(onCommit).toHaveBeenCalledOnce();
  });

  it("belong to the input method while it composes a word", () => {
    const { onCommit, onCancel, press } = field();
    const composing = { nativeEvent: { isComposing: true } };
    press({ key: "Enter", ...composing });
    press({ key: "Escape", ...composing });
    expect(onCommit).not.toHaveBeenCalled();
    expect(onCancel).not.toHaveBeenCalled();
  });
});
