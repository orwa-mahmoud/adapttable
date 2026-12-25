/** The row and batch editing buttons both Bootstrap kits draw. */
import type { Type } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { expect, it, vi } from "vitest";

import {
  AdaptBootstrapBatchEditButton,
  AdaptBootstrapRowEditButton,
} from "./editButtons";

async function draw(component: Type<unknown>, props: object) {
  const fixture = TestBed.createComponent(component);
  fixture.componentRef.setInput("props", props);
  await fixture.whenStable();
  return (fixture.nativeElement as HTMLElement).querySelector("button")!;
}

it("names a row control in its tooltip when it draws an icon, and in text otherwise", async () => {
  const onClick = vi.fn();
  const control = { part: "row-edit-begin", label: "Edit row", onClick };
  const icon = await draw(AdaptBootstrapRowEditButton, {
    ...control,
    face: { kind: "host", icon: "✎" },
  });
  expect(icon.textContent.trim()).toBe("✎");
  expect(icon.title).toBe("Edit row");
  expect(icon.getAttribute("aria-label")).toBe("Edit row");
  icon.click();
  expect(onClick).toHaveBeenCalledOnce();

  const text = await draw(AdaptBootstrapRowEditButton, {
    ...control,
    face: { kind: "label" },
  });
  expect(text.textContent.trim()).toBe("Edit row");
  expect(text.hasAttribute("title")).toBe(false);
});

it("keeps Bootstrap's look on a batch button that carries the host's class", async () => {
  const onClick = vi.fn();
  const save = await draw(AdaptBootstrapBatchEditButton, {
    part: "batch-edit-save",
    label: "Save all",
    className: "mine",
    onClick,
  });
  expect(save.dataset["adapttablePart"]).toBe("batch-edit-save");
  expect([...save.classList]).toEqual(expect.arrayContaining(["btn", "mine"]));
  save.click();
  expect(onClick).toHaveBeenCalledOnce();
});
