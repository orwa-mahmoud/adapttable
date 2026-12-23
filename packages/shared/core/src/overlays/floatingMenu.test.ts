import { afterEach, describe, expect, it, vi } from "vitest";

import { floatMenu } from "./floatingMenu";

afterEach(() => {
  document.body.innerHTML = "";
});

function openMenu(dir = "ltr") {
  document.body.innerHTML = `<div style="direction: ${dir}">
    <details open><summary>More</summary><div><button>Edit</button></div></details>
    <p>Outside</p>
  </div>`;
  const menu = document.querySelector("details")!;
  return {
    menu,
    list: menu.querySelector("div")!,
    trigger: menu.querySelector("summary")!,
    outside: document.querySelector("p")!,
  };
}

const press = (target: Element) =>
  target.dispatchEvent(
    new Event("pointerdown", { bubbles: true, composed: true })
  );

describe("floatMenu", () => {
  it("places the list beside its trigger and follows scrolling and resizing", () => {
    const { menu, list, trigger } = openMenu("rtl");
    const place = vi.fn();
    const end = floatMenu(menu, list, place);
    expect(place).toHaveBeenLastCalledWith(list, trigger, "rtl");
    window.dispatchEvent(new Event("resize"));
    document.dispatchEvent(new Event("scroll"));
    expect(place).toHaveBeenCalledTimes(3);
    end();
    window.dispatchEvent(new Event("resize"));
    expect(place).toHaveBeenCalledTimes(3);
  });

  it("closes on a press outside the menu and stays open on one inside", () => {
    const { menu, list, outside } = openMenu();
    const end = floatMenu(menu, list, vi.fn());
    press(list.querySelector("button")!);
    expect(menu.open).toBe(true);
    press(outside);
    expect(menu.open).toBe(false);
    menu.open = true;
    end();
    press(outside);
    expect(menu.open).toBe(true);
  });

  it("shows the list in the top layer where the browser has one", () => {
    const { menu, list } = openMenu();
    const showPopover = vi.fn();
    Object.assign(list, { showPopover });
    const end = floatMenu(menu, list, vi.fn());
    expect(showPopover).toHaveBeenCalledOnce();
    expect(list.getAttribute("popover")).toBe("manual");
    end();
    expect(list.hasAttribute("popover")).toBe(false);
  });
});
