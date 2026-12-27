import { act, renderHook } from "@testing-library/react";
import { startTransition } from "react";
import { describe, expect, it } from "vitest";

import { useChangedState } from "./useChangedState";

describe("useChangedState", () => {
  it("renders when the value moves, and hands over the last one written", () => {
    const { result } = renderHook(() => useChangedState(0));
    act(() => result.current[1](24));
    expect(result.current[0]).toBe(24);
    expect(result.current[2].current).toBe(24);
  });

  it("renders nothing for a value it already holds", () => {
    let renders = 0;
    const { result } = renderHook(() => {
      renders += 1;
      return useChangedState<number | undefined>(undefined);
    });
    act(() => result.current[1](undefined));
    act(() => startTransition(() => result.current[1](undefined)));
    expect(renders).toBe(1);

    act(() => result.current[1](24));
    act(() => result.current[1](24));
    expect(renders).toBe(2);
  });

  it("keeps one setter", () => {
    const { result } = renderHook(() => useChangedState("a"));
    const [, first] = result.current;
    act(() => first("b"));
    expect(result.current[1]).toBe(first);
  });
});
