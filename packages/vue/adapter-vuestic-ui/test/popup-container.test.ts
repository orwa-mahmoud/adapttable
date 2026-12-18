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
  const container = popupContainer(false);
  expect(container(trigger)).toBe(surface);
  // With no parent to stay beside, Vuestic UI's own default, the body, applies.
  expect(container(document.createElement("button"))).toBeUndefined();
  expect(container()).toBeUndefined();
});

it("leaves a teleported overlay without a target to Vuestic UI's default", () => {
  const trigger = document.createElement("button");
  document.body.append(trigger);
  expect(popupContainer(true)(trigger)).toBeUndefined();
});

it("passes a teleported overlay's named element or selector to Vuestic UI", () => {
  const portal = document.createElement("section");
  portal.id = "overlays";
  document.body.append(portal);
  const trigger = document.createElement("button");
  document.body.append(trigger);
  expect(popupContainer(true, portal)(trigger)).toBe(portal);
  expect(popupContainer(true, "#overlays")(trigger)).toBe("#overlays");
  expect(popupContainer(true, "#overlays")()).toBe("#overlays");
});
