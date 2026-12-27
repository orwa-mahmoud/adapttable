import type { FilterDef, FilterOption } from "@adapttable/core";
import { expect, it, vi } from "vitest";
import { effectScope, shallowRef } from "vue";

import { useFilterOptions } from "../src/filters/filterModels";

interface Row {
  team: string;
}
type Loader = () => Promise<readonly FilterOption[]>;

function filterOf(options: Loader): FilterDef<Row> {
  return { key: "team", type: "select", options };
}
const CORE = [{ value: "core", label: "Core" }];
const KITS = [{ value: "kits", label: "Kits" }];

it("keeps the choices on screen until the next loader brings others", async () => {
  const definition = shallowRef(filterOf(() => Promise.resolve(CORE)));
  const scope = effectScope();
  const state = scope.run(() => useFilterOptions(definition))!;
  expect(state.value).toEqual({ options: [], loading: true });
  await vi.waitFor(() => expect(state.value.options).toEqual(CORE));

  const shown = state.value;
  definition.value = filterOf(() => Promise.resolve([...CORE]));
  await new Promise((resolve) => setTimeout(resolve, 0));
  // The same choices again: nothing that shows them is drawn again.
  expect(state.value).toBe(shown);

  definition.value = filterOf(() => Promise.resolve(KITS));
  expect(state.value).toBe(shown);
  await vi.waitFor(() => expect(state.value.options).toEqual(KITS));
  scope.stop();
});

it("says once that a loader failed, however often the page is drawn", async () => {
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
  const failing = () => filterOf(() => Promise.reject(new Error("offline")));
  const definition = shallowRef(failing());
  const scope = effectScope();
  const state = scope.run(() => useFilterOptions(definition))!;
  await vi.waitFor(() => expect(state.value.error).toBeInstanceOf(Error));

  const failed = state.value;
  definition.value = failing();
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(state.value).toBe(failed);

  definition.value = filterOf(() => Promise.resolve(CORE));
  await vi.waitFor(() =>
    expect(state.value).toEqual({ options: CORE, loading: false })
  );
  scope.stop();
});

it("starts empty for another filter", async () => {
  const definition = shallowRef(filterOf(() => Promise.resolve(CORE)));
  const scope = effectScope();
  const state = scope.run(() => useFilterOptions(definition))!;
  await vi.waitFor(() => expect(state.value.options).toEqual(CORE));
  definition.value = {
    ...filterOf(() => Promise.resolve(KITS)),
    key: "kit",
  };
  expect(state.value).toEqual({ options: [], loading: true });
  scope.stop();
});
