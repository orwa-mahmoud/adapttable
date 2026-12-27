import { afterEach, describe, expect, it } from "vitest";

import { keepPagerFocus } from "./pagerFocus";

/** A pager on its last page, as the press on "next" leaves it. */
function pager(next: string): HTMLElement {
  document.body.innerHTML = `
    <button id="outside" aria-current="page">Docs</button>
    <footer><select></select><nav>
      <button id="prev">‹</button>
      <button id="one">1</button>
      <button id="two" aria-current="page">2</button>
      ${next}
    </nav></footer>`;
  const button = document.querySelector<HTMLElement>("#next")!;
  button.focus();
  return button;
}

describe("keepPagerFocus", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("moves focus from a button that is now disabled to the current page", () => {
    const next = pager('<button id="next">›</button>');
    next.setAttribute("disabled", "");
    expect(keepPagerFocus(next)).toBe(true);
    expect(document.activeElement?.id).toBe("two");
  });

  it("focuses the list item when the mark inside it takes no focus", () => {
    document.body.innerHTML = `<ul>
      <li id="current" tabindex="0"><a aria-current="page">2</a></li>
      <li id="next" aria-disabled="true"><button disabled>›</button></li>
    </ul>`;
    expect(keepPagerFocus(document.querySelector("#next"))).toBe(true);
    expect(document.activeElement?.id).toBe("current");
  });

  it("does so when the browser has taken the focus off it already", () => {
    const next = pager('<button id="next">›</button>');
    next.setAttribute("disabled", "");
    next.blur();
    expect(keepPagerFocus(next)).toBe(true);
    expect(document.activeElement?.id).toBe("two");
  });

  it("leaves focus the reader has put somewhere else", () => {
    const next = pager('<button id="next">›</button>');
    next.setAttribute("disabled", "");
    document.querySelector<HTMLElement>("#outside")!.focus();
    expect(keepPagerFocus(next)).toBe(false);
    expect(document.activeElement?.id).toBe("outside");
  });

  it("does so for a list item that says it is disabled", () => {
    const next = pager('<ul><li id="next" tabindex="0">›</li></ul>');
    next.setAttribute("aria-disabled", "true");
    expect(keepPagerFocus(next)).toBe(true);
    expect(document.activeElement?.id).toBe("two");
  });

  it("leaves focus on a button that still works", () => {
    const next = pager('<button id="next">›</button>');
    expect(keepPagerFocus(next)).toBe(false);
    expect(document.activeElement).toBe(next);
    expect(keepPagerFocus(null)).toBe(false);
  });
});
