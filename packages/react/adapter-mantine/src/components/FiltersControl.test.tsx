import { MantineProvider, Popover } from "@mantine/core";
import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { FiltersButton } from "./FiltersControl";

const noop = (): void => undefined;

function Anchored(props: {
  readonly count: number;
  readonly targetRef: (node: HTMLButtonElement | null) => void;
  readonly elementRef: (node: HTMLButtonElement | null) => void;
}) {
  return (
    <MantineProvider>
      <Popover>
        <Popover.Target ref={props.targetRef}>
          <FiltersButton
            elementRef={props.elementRef}
            label="Filters"
            count={props.count}
            open={false}
            expanded={false}
            onPointerDown={noop}
            onClick={noop}
          />
        </Popover.Target>
      </Popover>
    </MantineProvider>
  );
}

describe("Mantine FiltersButton", () => {
  it("keeps its popover anchored across re-renders", () => {
    const targetRef = vi.fn<(node: HTMLButtonElement | null) => void>();
    const elementRef = vi.fn<(node: HTMLButtonElement | null) => void>();
    const view = render(
      <Anchored count={0} targetRef={targetRef} elementRef={elementRef} />
    );
    view.rerender(
      <Anchored count={1} targetRef={targetRef} elementRef={elementRef} />
    );
    view.rerender(
      <Anchored count={2} targetRef={targetRef} elementRef={elementRef} />
    );

    const button = view.getByRole("button", { name: /filters/i });
    expect(targetRef.mock.calls).toEqual([[button]]);
    expect(elementRef.mock.calls).toEqual([[button]]);
  });
});
