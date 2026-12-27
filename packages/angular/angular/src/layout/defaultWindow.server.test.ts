/**
 * A table that windows by itself, rendered on a server platform: the markup
 * a browser adopts holds every row, and the window's code is never asked for.
 */
import { PLATFORM_ID } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  drawnIds,
  LONG,
  mountWindowHost,
  spacerHeight,
  windowLongTables,
  windowRows,
} from "../../test/defaultWindow";

const requested = vi.hoisted(() => vi.fn());
vi.mock("./windowLoader", () => ({
  virtualize: () => {
    requested();
    return new Promise(() => undefined);
  },
}));

describe("a long table on a server platform", () => {
  let measured: () => void;

  beforeEach(() => {
    measured = windowLongTables();
    TestBed.configureTestingModule({
      providers: [{ provide: PLATFORM_ID, useValue: "server" }],
    });
  });

  afterEach(() => {
    measured();
    TestBed.resetTestingModule();
    document.body.replaceChildren();
  });

  it("draws every row and card, with no spacer and no request for the window", async () => {
    const everyId = windowRows(LONG).map((row) => row.id);
    const desktop = mountWindowHost();
    const phone = mountWindowHost((host) => {
      host.forceMobile.set(true);
    });
    await desktop.whenStable();
    await phone.whenStable();
    for (const fixture of [desktop, phone]) {
      const root = fixture.nativeElement as HTMLElement;
      expect(drawnIds(root)).toEqual(everyId);
      expect(spacerHeight(root)).toBeUndefined();
    }
    expect(requested).not.toHaveBeenCalled();
  });
});
