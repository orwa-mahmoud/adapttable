import { afterEach, describe, expect, it, vi } from "vitest";

import { fold } from "./fold";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("fold", () => {
  it("matches a published name whatever the browser's language", () => {
    // What `toLocaleLowerCase` answers in a Turkish browser.
    vi.spyOn(String.prototype, "toLocaleLowerCase").mockImplementation(
      function (this: string) {
        return this.replaceAll("I", "ı").replaceAll("İ", "i").toLowerCase();
      }
    );
    expect(fold(" CONTAINS ")).toBe(fold("contains"));
    expect(fold("STATUS_ID")).toBe(fold("status_id"));
  });

  it("finds a Turkish label in either case", () => {
    expect(fold("İSİM")).toBe(fold("isim"));
    expect(fold("IŞIK")).toBe(fold("ışık"));
    expect(fold("Işık")).toBe(fold("IŞIK"));
  });

  it("keeps different names apart", () => {
    expect(fold("name")).not.toBe(fold("names"));
    expect(fold("été")).not.toBe(fold("ete"));
  });
});
