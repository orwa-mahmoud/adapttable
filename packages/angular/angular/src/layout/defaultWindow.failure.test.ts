/**
 * A table that windows by itself, when the window's code does not load.
 */
import { TestBed } from "@angular/core/testing";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  drawnIds,
  firstScreenful,
  LONG,
  mountWindowHost,
  spacerHeight,
  windowLongTables,
  windowRows,
} from "../../test/defaultWindow";

const loader = vi.hoisted(() => {
  let fail: () => void = () => undefined;
  const failed = new Promise<never>((_resolve, reject) => {
    fail = () => {
      reject(new Error("window failed"));
    };
  });
  return {
    requested: vi.fn(),
    failed,
    fail: () => {
      fail();
    },
  };
});
vi.mock("./windowLoader", () => ({
  virtualize: () => {
    loader.requested();
    return loader.failed;
  },
}));

describe("a window whose code does not load", () => {
  let measured: () => void;

  beforeEach(() => {
    measured = windowLongTables();
  });

  afterEach(() => {
    measured();
    TestBed.resetTestingModule();
    document.body.replaceChildren();
  });

  it("draws every row, reports the error once, and is not asked for again", async () => {
    const error = vi
      .spyOn(console, "error")
      .mockImplementation(() => undefined);
    const reports = (): unknown[][] =>
      error.mock.calls.filter((call) =>
        String(call[0]).includes("the row window did not load")
      );
    const everyId = windowRows(LONG).map((row) => row.id);

    const first = mountWindowHost();
    await first.whenStable();
    const root = first.nativeElement as HTMLElement;
    expect(drawnIds(root)).toEqual(firstScreenful(LONG, "desktop").ids);
    await vi.waitFor(() => {
      expect(loader.requested).toHaveBeenCalledOnce();
    });

    loader.fail();
    await vi.waitFor(async () => {
      await first.whenStable();
      expect(drawnIds(root)).toEqual(everyId);
    });
    expect(spacerHeight(root)).toBeUndefined();
    expect(reports()).toHaveLength(1);
    expect(reports()[0]?.[1]).toEqual(new Error("window failed"));

    const second = mountWindowHost((host) => {
      host.forceMobile.set(true);
    });
    await vi.waitFor(async () => {
      await second.whenStable();
      expect(drawnIds(second.nativeElement as HTMLElement)).toEqual(everyId);
    });
    expect(loader.requested).toHaveBeenCalledOnce();
    expect(reports()).toHaveLength(1);
  });
});
