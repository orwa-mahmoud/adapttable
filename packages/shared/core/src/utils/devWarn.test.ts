import { afterEach, describe, expect, it, vi } from "vitest";

import { devWarn, resetDevWarnings } from "./devWarn";

afterEach(() => {
  resetDevWarnings();
  vi.restoreAllMocks();
});

describe("devWarn", () => {
  it("logs a prefixed warning once per unique message", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    devWarn("something is off");
    devWarn("something is off");
    devWarn("something else");
    expect(warn).toHaveBeenCalledTimes(2);
    expect(warn).toHaveBeenCalledWith("[adapttable] something is off");
    expect(warn).toHaveBeenCalledWith("[adapttable] something else");
  });

  it("logs a caught error as it is, once for each error text", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const offline = new Error("offline");
    const denied = new Error("denied");
    devWarn("the choices did not load", offline);
    devWarn("the choices did not load", new Error("offline"));
    devWarn("the choices did not load", denied);
    expect(warn.mock.calls).toEqual([
      ["[adapttable] the choices did not load", offline],
      ["[adapttable] the choices did not load", denied],
    ]);
    expect(warn.mock.calls[0]?.[1]).toBe(offline);
  });

  it("logs every message a check finds, once each", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    devWarn(() => ["first", "second"]);
    devWarn(() => ["second"]);
    devWarn(() => []);
    expect(warn.mock.calls).toEqual([
      ["[adapttable] first"],
      ["[adapttable] second"],
    ]);
  });

  it("does not look for a warning in production builds", () => {
    const check = vi.fn(() => ["never shown"]);
    vi.stubEnv("NODE_ENV", "production");
    try {
      devWarn(check);
      expect(check).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it("is silent in production builds", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    vi.stubEnv("NODE_ENV", "production");
    try {
      devWarn("never shown");
      expect(warn).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllEnvs();
    }
  });
});
