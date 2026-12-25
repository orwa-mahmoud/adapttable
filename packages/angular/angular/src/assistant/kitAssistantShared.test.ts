import type { TableAssistantProps } from "@adapttable/angular";
import { describe, expect, it, vi } from "vitest";

import {
  accentTableAssistantProps,
  assistantExamplesSelect,
  assistantSelectValue,
  assistantTextareaValue,
  closeDialogOnEscape,
  tableAssistantButtonInlineStyle,
} from "./kitAssistantShared";

describe("kitAssistantShared", () => {
  it("styles only the launcher part", () => {
    expect(tableAssistantButtonInlineStyle("assistant-launcher")).toMatchObject(
      {
        borderRadius: "50%",
      }
    );
    expect(tableAssistantButtonInlineStyle("assistant-close")).toEqual({});
  });

  it("accents assistant props", () => {
    const base = { open: true } as TableAssistantProps;
    expect(accentTableAssistantProps(base)).toMatchObject({
      accent: "AccentColor",
      open: true,
    });
  });

  it("reads native control values", () => {
    const textarea = document.createElement("textarea");
    textarea.value = "draft";
    const areaEvent = { target: textarea } as unknown as Event;
    expect(assistantTextareaValue(areaEvent)).toBe("draft");

    const select = document.createElement("select");
    select.innerHTML = "<option value='en'>en</option>";
    select.value = "en";
    const selectEvent = { target: select } as unknown as Event;
    expect(assistantSelectValue(selectEvent)).toBe("en");
  });

  it("ignores disabled example picks", () => {
    const picks: string[] = [];
    assistantExamplesSelect(true, (id) => picks.push(id), "a");
    assistantExamplesSelect(false, (id) => picks.push(id), "b");
    expect(picks).toEqual(["b"]);
  });

  it("closes on Escape", () => {
    let closed = 0;
    const event = {
      key: "Escape",
      defaultPrevented: false,
      preventDefault: vi.fn(),
      stopPropagation: vi.fn(),
    } as unknown as KeyboardEvent;
    closeDialogOnEscape(event, () => {
      closed += 1;
    });
    expect(closed).toBe(1);
  });

  it("leaves an Escape a control inside already took", () => {
    const close = vi.fn();
    const event = new KeyboardEvent("keydown", {
      key: "Escape",
      cancelable: true,
    });
    event.preventDefault();
    closeDialogOnEscape(event, close);
    expect(close).not.toHaveBeenCalled();
  });
});
