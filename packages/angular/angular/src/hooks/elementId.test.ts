import { Injector, PLATFORM_ID } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { describe, expect, it } from "vitest";

import { injectElementId } from "./elementId";

/** The ids of three elements on a page drawn for the platform. */
function idsOn(platform: "browser" | "server"): string[] {
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    providers: [{ provide: PLATFORM_ID, useValue: platform }],
  });
  const injector = TestBed.inject(Injector);
  return ["panel", "panel", "list"].map((kind) =>
    injectElementId(kind, injector)
  );
}

describe("injectElementId", () => {
  it("gives every request to a server the ids a browser starts with", () => {
    const first = idsOn("server");
    expect(idsOn("server")).toEqual(first);
    expect(idsOn("browser")).toEqual(first);
  });

  it("gives two applications on one page different ids", () => {
    const first = idsOn("browser");
    const second = idsOn("browser");
    expect(second.filter((id) => first.includes(id))).toEqual([]);
  });
});
