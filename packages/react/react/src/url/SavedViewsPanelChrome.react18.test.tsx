/**
 * The rename field on React 18, where a `ref` written on a function component
 * never reaches its props.
 */
import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import {
  SavedViewsPanelChrome,
  type SavedViewsPanelSlots,
} from "./SavedViewsPanelChrome";

type CreateElement = (
  type: unknown,
  props: Record<string, unknown>,
  ...rest: unknown[]
) => unknown;

/** An element factory that holds a function component's `ref` back. */
function withoutComponentRefs(create: CreateElement): CreateElement {
  return (type, props, ...rest) => {
    if (typeof type !== "function" || !("ref" in props)) {
      return create(type, props, ...rest);
    }
    const others = { ...props };
    delete others.ref;
    return create(type, others, ...rest);
  };
}

vi.mock("react/jsx-runtime", async (load) => {
  const runtime = await load<Record<"jsx" | "jsxs", CreateElement>>();
  return {
    ...runtime,
    jsx: withoutComponentRefs(runtime.jsx),
    jsxs: withoutComponentRefs(runtime.jsxs),
  };
});
vi.mock("react/jsx-dev-runtime", async (load) => {
  const runtime = await load<Record<"jsxDEV", CreateElement>>();
  return { ...runtime, jsxDEV: withoutComponentRefs(runtime.jsxDEV) };
});

const slots: SavedViewsPanelSlots = {
  Surface: ({ children }) => <div>{children}</div>,
  Empty: ({ message }) => <p>{message}</p>,
  // A kit whose control hands over an instance calls the ref itself.
  Input: ({ label, ref, value }) => (
    <input
      aria-label={label}
      readOnly
      value={value}
      ref={(node) => {
        ref(node);
      }}
    />
  ),
  Row: ({ name, controls }) => (
    <div>
      {name}
      {controls.map((control) => (
        <button key={control.key} type="button" onClick={control.onPress}>
          {control.label}
        </button>
      ))}
    </div>
  ),
};

it("focuses the rename field", () => {
  render(
    <SavedViewsPanelChrome
      views={[{ name: "Mine", search: "t.q=a" }]}
      slots={slots}
      onApply={vi.fn()}
      onRename={vi.fn()}
      onMove={vi.fn()}
      onSetDefault={vi.fn()}
      onRemove={vi.fn()}
    />
  );
  fireEvent.click(screen.getByRole("button", { name: "Rename view: Mine" }));

  expect(screen.getByDisplayValue("Mine")).toHaveFocus();
});
