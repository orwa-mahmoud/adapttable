import { afterEach, beforeEach, expect, it, vi } from "vitest";

/** A fresh copy of the loader, as a new document has it. */
const freshLoader = () => import("./windowLoader");

beforeEach(() => {
  vi.resetModules();
});

afterEach(() => {
  vi.doUnmock("./AutoWindow");
  vi.restoreAllMocks();
});

it("tells every table once the window's code is there", async () => {
  const AutoWindow = () => null;
  vi.doMock("./AutoWindow", () => ({ AutoWindow }));
  const loader = await freshLoader();
  const heard = vi.fn();
  const gone = vi.fn();
  loader.onWindowLoaded(heard);
  loader.onWindowLoaded(gone)();
  expect(loader.loadedWindow()).toBeUndefined();
  loader.loadWindow();
  loader.loadWindow();
  await vi.waitFor(() => expect(heard).toHaveBeenCalledTimes(1));
  expect(loader.loadedWindow()).toBe(AutoWindow);
  expect(gone).not.toHaveBeenCalled();
  expect(loader.serverWindow()).toBeUndefined();
});

it("says why the window did not load, and that every row is drawn", async () => {
  vi.doMock("./AutoWindow", () => {
    throw new Error("offline");
  });
  const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
  const loader = await freshLoader();
  const heard = vi.fn();
  loader.onWindowLoaded(heard);
  loader.loadWindow();
  await vi.waitFor(() => expect(heard).toHaveBeenCalledTimes(1));
  expect(loader.loadedWindow()).toBe("failed");
  expect(warn).toHaveBeenCalledWith(
    expect.stringContaining("the table draws every row"),
    expect.any(Error)
  );
});
