import { afterEach, expect, it } from "vitest";

import { popupContainer } from "../src/controls/popupContainer";

afterEach(() => {
  document.body.replaceChildren();
});

it("keeps an overlay beside its trigger unless it is teleported", () => {
  const surface = document.createElement("div");
  const trigger = document.createElement("button");
  surface.append(trigger);
  document.body.append(surface);
  const container = popupContainer(false)!;
  expect(container(trigger)).toBe(surface);
  expect(container(document.createElement("button"))).toBe(document.body);
  expect(container()).toBe(document.body);
});

it("leaves a teleported overlay without a target to Ant Design Vue", () => {
  expect(popupContainer(true)).toBeUndefined();
});

it("mounts a teleported overlay in the named element or selector", () => {
  const portal = document.createElement("section");
  portal.id = "overlays";
  document.body.append(portal);
  expect(popupContainer(true, portal)!()).toBe(portal);
  const trigger = document.createElement("button");
  document.body.append(trigger);
  expect(popupContainer(true, "#overlays")!(trigger)).toBe(portal);
  expect(popupContainer(true, "#overlays")!()).toBe(portal);
  expect(popupContainer(true, "#missing")!(trigger)).toBe(document.body);
});
