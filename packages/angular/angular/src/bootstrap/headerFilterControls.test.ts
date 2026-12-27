/** The fields of a compact header filter both Bootstrap kits draw. */
import type { Type } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { expect, it, vi } from "vitest";

import {
  AdaptBootstrapHeaderFilterRange,
  AdaptBootstrapHeaderFilterSearch,
  AdaptBootstrapHeaderFilterSelect,
} from "./headerFilterControls";

async function draw<T extends HTMLElement>(
  component: Type<unknown>,
  props: object
): Promise<T> {
  const fixture = TestBed.createComponent(component);
  fixture.componentRef.setInput("props", props);
  await fixture.whenStable();
  return (fixture.nativeElement as HTMLElement).querySelector<T>(
    "input, select"
  )!;
}

it("reports each keystroke of a search under its column's name", async () => {
  const onChange = vi.fn();
  const search = await draw<HTMLInputElement>(
    AdaptBootstrapHeaderFilterSearch,
    { label: "Name", placeholder: "Filter", value: "Ad", onChange }
  );
  expect(search.getAttribute("aria-label")).toBe("Name");
  expect(search.placeholder).toBe("Filter");
  expect(search.value).toBe("Ad");
  search.value = "Ada";
  search.dispatchEvent(new Event("input"));
  expect(onChange).toHaveBeenCalledExactlyOnceWith("Ada");
});

it("shows the chosen option and reports another", async () => {
  const onChange = vi.fn();
  const select = await draw<HTMLSelectElement>(
    AdaptBootstrapHeaderFilterSelect,
    {
      label: "Team",
      value: "web",
      options: [
        { value: "", label: "All" },
        { value: "web", label: "Web" },
      ],
      onChange,
    }
  );
  expect(select.selectedOptions[0]?.textContent?.trim()).toBe("Web");
  select.value = "";
  select.dispatchEvent(new Event("change"));
  expect(onChange).toHaveBeenCalledExactlyOnceWith("");
});

it("edits a bound with the input its type asks for", async () => {
  const onChange = vi.fn();
  const from = await draw<HTMLInputElement>(AdaptBootstrapHeaderFilterRange, {
    label: "From",
    type: "date",
    value: "2026-01-02",
    onChange,
  });
  expect(from.type).toBe("date");
  expect(from.value).toBe("2026-01-02");
  from.value = "2026-02-03";
  from.dispatchEvent(new Event("input"));
  expect(onChange).toHaveBeenCalledExactlyOnceWith("2026-02-03");
});
