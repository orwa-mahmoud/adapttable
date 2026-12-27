import { expect, it } from "vitest";

import { focusedElement } from "./focusedElement";

it("names the focused control inside nested shadow roots", () => {
  const within = (parent: ParentNode): ShadowRoot => {
    const host = document.createElement("section");
    parent.append(host);
    return host.attachShadow({ mode: "open" });
  };
  const inner = within(within(document.body));
  const field = document.createElement("input");
  inner.append(field);
  expect(focusedElement()).toBe(document.body);
  field.focus();
  expect(document.activeElement?.tagName).toBe("SECTION");
  expect(focusedElement(document)).toBe(field);
});
