import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { resetDevWarnings } from "../utils/devWarn";
import { warnEditableWithoutWriter } from "./editableWithoutWriter";

const save = () => undefined;

describe("warnEditableWithoutWriter", () => {
  beforeEach(() => {
    resetDevWarnings();
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("names the missing handler when columns are editable and nothing writes", () => {
    warnEditableWithoutWriter(true, {});
    expect(console.warn).toHaveBeenCalledWith(
      expect.stringContaining("editing(handler)")
    );
  });

  it.each([
    "onCellEdit",
    "onRowEdit",
    "onBatchEdit",
    "onCellPaste",
    "onCellFill",
  ])("is quiet once %s takes the new values", (handler) => {
    warnEditableWithoutWriter(true, { [handler]: save });
    expect(console.warn).not.toHaveBeenCalled();
  });

  it("is quiet for a table nobody edits", () => {
    warnEditableWithoutWriter(false, {});
    expect(console.warn).not.toHaveBeenCalled();
  });
});
