/**
 * What a filter field's boxes are called and hold, as a reader meets them in
 * the filters form.
 */
import type { ExtraFilters, FilterDef } from "@adapttable/core";
import { resolveLabels } from "@adapttable/core/locale";
import { afterEach, describe, expect, it } from "vitest";
import { type EffectScope, effectScope, isVNode, shallowRef } from "vue";

import { FilterFieldChrome, useFilterField } from "../src/filters";

interface Row {
  readonly id: string;
}
const labels = resolveLabels(undefined);
const scopes: EffectScope[] = [];
afterEach(() => {
  for (const scope of scopes.splice(0)) scope.stop();
});

function field(def: FilterDef<Row>, start: ExtraFilters = {}) {
  const extra = shallowRef<ExtraFilters>(start);
  const scope = effectScope();
  scopes.push(scope);
  const model = scope.run(() =>
    useFilterField<Row>(() => ({
      id: "field",
      def,
      labels,
      source: {
        extra: extra.value,
        allFilteredRows: [],
        setExtra: (key, value) => {
          extra.value = { ...extra.value, [key]: value };
        },
        setExtras: (patch) => {
          extra.value = { ...extra.value, ...patch };
        },
      },
    }))
  )!;
  const select = (index: number) => {
    const found = model.value.controls[index];
    if (found?.kind !== "select") throw new Error(`No select at ${index}`);
    return found.props;
  };
  const input = (index: number) => {
    const found = model.value.controls[index];
    if (found?.kind !== "input") throw new Error(`No input at ${index}`);
    return found.props;
  };
  const names = () =>
    model.value.controls.map(({ props }) => props.attrs["aria-label"]);
  return { extra, model, select, input, names };
}

describe("the boxes of a filter field", () => {
  it("offers the relative days by name, with a count where one is needed", () => {
    const { extra, model, select, input } = field({
      key: "due",
      type: "dateRange",
    });
    select(0).onChange("relative");
    const days = select(1);
    expect(days.options).toContainEqual({
      value: "today",
      label: labels.relToday,
    });
    expect(days.value).toBe("today");
    expect(model.value.controls).toHaveLength(2);

    days.onChange("last");
    expect(Object.values(extra.value)).toContain("last:7");
    expect(select(1).value).toBe("last");
    const count = input(2);
    expect(count).toMatchObject({ type: "number", value: "7" });
    count.onChange("30");
    expect(Object.values(extra.value)).toContain("last:30");
    days.onChange("nonsense");
    expect(Object.values(extra.value)).toContain("last:30");
  });

  it("names each bound of a range, inside a group named by the filter", () => {
    const { select, input, names, model } = field({
      key: "amount",
      type: "numberRange",
      label: "Amount",
    });
    select(0).onChange("between");
    expect(names()).toEqual([labels.operator, labels.from, labels.to]);
    expect(input(1).attrs.placeholder).toBe(labels.from);
    select(0).onChange("gte");
    expect(names()).toEqual([labels.operator, labels.value]);

    const drawn = FilterFieldChrome({
      model: model.value,
      controls: { Input: () => "", Select: () => "", Checkbox: () => "" },
    });
    expect(isVNode(drawn) ? drawn.props : null).toMatchObject({
      role: "group",
      "aria-labelledby": "field",
    });
  });

  it("leaves a date bound the hint of its own date box", () => {
    const { select, input } = field({ key: "due", type: "dateRange" });
    select(0).onChange("between");
    expect(input(1).attrs["aria-label"]).toBe(labels.from);
    expect(input(1).attrs.placeholder).toBeUndefined();
  });

  it("shows a text filter's placeholder in its box", () => {
    const { input } = field({
      key: "name",
      type: "text",
      placeholder: "Name or email",
    });
    expect(input(1).attrs.placeholder).toBe("Name or email");
  });

  it("calls the empty choice of a select filter all", () => {
    const { select } = field({ key: "team", type: "select", options: [] });
    expect(select(0).options[0]).toEqual({
      value: "",
      label: labels.filterAll,
    });
  });
});
