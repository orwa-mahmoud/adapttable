import { act, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { expect, it } from "vitest";

import { FeatureProviders, slotRender } from "../features/providers";
import { FILTER_POPOVER } from "../features/slotKeys";
import { applyTableFeatures } from "../features/tableFeature";
import { createFiltersControl } from "./filtersControl";
import type { FiltersControlProps } from "./filtersRegion";

const FiltersControl = createFiltersControl({
  FiltersButton: ({ elementRef, label, onClick }) => (
    <button ref={elementRef} type="button" onClick={onClick}>
      {label}
    </button>
  ),
  filtersPopover: "anchor",
});

/** A panel whose "Clear all" goes away once the filters are clear. */
function Page() {
  const [active, setActive] = useState(true);
  const props = applyTableFeatures({
    features: [
      {
        id: "panel",
        renders: [
          slotRender(FILTER_POPOVER, ({ onClearFilters, onClose }) => (
            <div role="dialog">
              {active ? (
                <button type="button" onClick={onClearFilters}>
                  Clear all
                </button>
              ) : null}
              <button type="button" onClick={onClose}>
                Done
              </button>
            </div>
          )),
        ],
      },
    ],
  });
  return (
    <FeatureProviders props={props}>
      <FiltersControl
        {...({
          hasFilters: true,
          filtersMode: "popover",
          filtersOpen: true,
          labels: { filters: "Filters" },
          onClearFilters: () => {
            setActive(false);
          },
        } as unknown as FiltersControlProps)}
      />
    </FeatureProviders>
  );
}

it("clears the filters from the panel and keeps the keyboard in it", async () => {
  render(<Page />);
  const clear = screen.getByRole("button", { name: "Clear all" });
  clear.focus();
  fireEvent.click(clear);
  await act(
    () =>
      new Promise((resolve) => {
        requestAnimationFrame(resolve);
      })
  );
  expect(clear).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Done" })).toHaveFocus();
});
