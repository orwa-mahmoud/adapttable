import { render } from "@testing-library/react";
import { createRef, type Ref } from "react";
import { describe, expect, it, vi } from "vitest";

import { mergeRefs } from "./refs";

function Control(props: {
  readonly label: string;
  readonly first?: Ref<HTMLButtonElement>;
  readonly second?: Ref<HTMLButtonElement>;
}) {
  // Kit controls opt out of the compiler, so nothing memoizes the call.
  "use no memo";
  return (
    <button type="button" ref={mergeRefs(props.first, props.second)}>
      {props.label}
    </button>
  );
}

describe("mergeRefs", () => {
  it("fills every ref and keeps the element attached across re-renders", () => {
    const callback = vi.fn<(node: HTMLButtonElement | null) => void>();
    const object = createRef<HTMLButtonElement>();
    const view = render(<Control label="a" first={callback} second={object} />);
    view.rerender(<Control label="b" first={callback} second={object} />);
    view.rerender(<Control label="c" first={callback} second={object} />);

    const button = view.getByRole("button");
    expect(callback.mock.calls).toEqual([[button]]);
    expect(object.current).toBe(button);
  });

  it("skips an absent ref and clears every ref on unmount", () => {
    const callback = vi.fn<(node: HTMLButtonElement | null) => void>();
    const view = render(<Control label="a" second={callback} />);
    const button = view.getByRole("button");
    view.unmount();
    expect(callback.mock.calls).toEqual([[button], [null]]);
  });

  it("hands a changed ref the element and releases the one it replaced", () => {
    const before = vi.fn<(node: HTMLButtonElement | null) => void>();
    const after = vi.fn<(node: HTMLButtonElement | null) => void>();
    const view = render(<Control label="a" first={before} />);
    view.rerender(<Control label="a" first={after} />);

    const button = view.getByRole("button");
    expect(before.mock.calls).toEqual([[button], [null]]);
    expect(after.mock.calls).toEqual([[button]]);
  });
});
