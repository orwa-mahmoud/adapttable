import { describe, expect, it } from "vitest";

import { resolveLabels } from "../labels";
import { filterOpOptions, relativeTokenEditor } from "./filterFieldChoices";
import { NUMBER_OP_LABEL_KEYS } from "./operators";
import { RELATIVE_PRESETS } from "./relativeDates";

const labels = resolveLabels({ opAtLeast: "Mindestens" });

describe("filterOpOptions", () => {
  it("captions each operator from the labels, in the order given", () => {
    expect(
      filterOpOptions(["gte", "eq"], NUMBER_OP_LABEL_KEYS, labels)
    ).toEqual([
      { value: "gte", label: "Mindestens" },
      { value: "eq", label: labels.opEqual },
    ]);
  });

  it("shows an operator without a label key as itself", () => {
    expect(filterOpOptions(["near"], NUMBER_OP_LABEL_KEYS, labels)).toEqual([
      { value: "near", label: "near" },
    ]);
  });
});

describe("relativeTokenEditor", () => {
  it("offers every window under its own label", () => {
    const { options } = relativeTokenEditor("today", labels);
    expect(options.map((option) => option.value)).toEqual(RELATIVE_PRESETS);
    expect(options[0]).toEqual({ value: "today", label: labels.relToday });
  });

  it("asks for a count only where the window takes one", () => {
    expect(relativeTokenEditor("thisWeek", labels)).toMatchObject({
      preset: "thisWeek",
      counted: false,
    });
    expect(relativeTokenEditor("next:3", labels)).toMatchObject({
      preset: "next",
      n: 3,
      counted: true,
    });
    expect(relativeTokenEditor("nonsense", labels).preset).toBe("today");
  });

  it("keeps the count when the window changes, and the window when it does", () => {
    const editor = relativeTokenEditor("last:14", labels);
    expect(editor.writePreset("next")).toBe("next:14");
    expect(editor.writePreset("yesterday")).toBe("yesterday");
    expect(editor.writeCount(30)).toBe("last:30");
    expect(editor.writeCount("5")).toBe("last:5");
  });

  it("stores 1 for an emptied count", () => {
    const editor = relativeTokenEditor("last:14", labels);
    expect(editor.writeCount("")).toBe("last:1");
    expect(editor.writeCount(null)).toBe("last:1");
  });
});
