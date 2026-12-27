/**
 * Filter chips on antd 6.0 to 6.3, which the adapter's peer range allows.
 *
 * There `Tag` draws its close control as a bare icon: an image outside the tab
 * order, with no slot for its style. This `Tag` draws what those versions do.
 */
import {
  defaultLabels,
  MobileTarget,
  type TableLabels,
} from "@adapttable/react/adapter";
import { fireEvent, render, screen } from "@testing-library/react";
import type { AriaAttributes, ReactNode, Ref } from "react";
import { describe, expect, it, vi } from "vitest";

import { Chips } from "./ActiveFilterChips";

vi.mock("antd", async (importOriginal) => {
  const { createElement, forwardRef } = await import("react");
  const Tag = forwardRef(function Tag(
    props: Readonly<{
      children?: ReactNode;
      closable?: AriaAttributes;
      onClose?: () => void;
    }>,
    ref: Ref<HTMLSpanElement>
  ) {
    return createElement(
      "span",
      { ref },
      props.children,
      createElement("span", {
        role: "img",
        tabIndex: -1,
        ...props.closable,
        onClick: () => props.onClose?.(),
      })
    );
  });
  return { ...(await importOriginal<object>()), Tag };
});

const labels: Required<TableLabels> = defaultLabels;

function chipsOf(onRemove: () => void, mobile: boolean) {
  return (
    <MobileTarget.Provider value={mobile}>
      <Chips
        chips={[{ key: "team", label: "Team: Core", onRemove }]}
        onClearAll={() => undefined}
        labels={labels}
      />
    </MobileTarget.Provider>
  );
}
const remove = () =>
  screen.getByRole("button", { name: labels.removeFilter("Team: Core") });

describe("filter chips whose tag draws a bare close icon", () => {
  it("are 24 px targets on a desktop and 44 px on a phone", () => {
    const { rerender } = render(chipsOf(vi.fn(), false));
    expect(remove()).toHaveAttribute("data-adapttable-part", "chip-remove");
    expect(remove()).toHaveStyle({ minWidth: "24px", minHeight: "24px" });

    rerender(chipsOf(vi.fn(), true));
    expect(remove()).toHaveStyle({ minWidth: "44px", minHeight: "44px" });

    rerender(chipsOf(vi.fn(), false));
    expect(remove()).toHaveStyle({ minWidth: "24px", minHeight: "24px" });
  });

  it("are removed from the keyboard, once a press", () => {
    const onRemove = vi.fn();
    render(chipsOf(onRemove, false));
    expect(remove()).toHaveAttribute("tabindex", "0");
    fireEvent.keyDown(remove(), { key: "Enter" });
    fireEvent.keyDown(remove(), { key: " " });
    fireEvent.keyDown(remove(), { key: "a" });
    expect(onRemove).toHaveBeenCalledTimes(2);
  });
});
