import { afterEach, expect, it } from "vitest";
import { effectScope, nextTick, ref, shallowRef } from "vue";

import {
  popupContainer,
  usePopupAlign,
  usePopupKey,
} from "../src/controls/popupContainer";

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

it("draws a control anew when its container moves after its list opened", () => {
  const container = shallowRef<HTMLElement>();
  const scope = effectScope();
  const [key, noteOpened] = scope.run(() =>
    usePopupKey(() => container.value)
  )!;
  const first = key.value;
  // Nothing has mounted yet, so the list opens in the right place by itself.
  container.value = document.createElement("div");
  expect(key.value).toBe(first);
  noteOpened();
  container.value = undefined;
  expect(key.value).not.toBe(first);
  scope.stop();
});

it("places an open popup again when a box around its field scrolls", async () => {
  const box = document.createElement("div");
  const elsewhere = document.createElement("div");
  const field = document.createElement("input");
  box.append(field);
  document.body.append(box, elsewhere);
  let top = 40;
  field.getBoundingClientRect = () => new DOMRect(8, top, 100, 32);
  const away = ref(false);
  const scope = effectScope();
  const align = scope.run(() =>
    usePopupAlign(
      () => field,
      () => away.value
    )
  )!;
  const scroll = (target: Element, to: number) => {
    top = to;
    target.dispatchEvent(new Event("scroll"));
    return align.value.place;
  };
  const closed = align.value.place;
  expect(scroll(box, 30)).toBe(closed);
  away.value = true;
  await nextTick();
  const opened = scroll(box, 20);
  expect(opened).not.toBe(closed);
  expect(scroll(elsewhere, 10)).toBe(opened);
  expect(scroll(box, 0)).not.toBe(opened);
  scope.stop();
  const stopped = align.value.place;
  expect(scroll(box, 50)).toBe(stopped);
});
