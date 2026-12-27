import { expect, it } from "vitest";

import { ownElements } from "./ownElements";

const TABLE = `<div data-adapttable-part="root" id="outer">
  <b id="one"></b>
  <div data-adapttable-part="root"><b id="nested"></b></div>
  <b id="two"></b>
</div>`;

it.each([
  ["the table", "#outer"],
  ["an element around it", "section"],
])("finds a table's own elements from %s", (_name, scope) => {
  document.body.innerHTML = `<section>${TABLE}</section>`;
  expect(
    ownElements(document.querySelector(scope)!, "b").map(({ id }) => id)
  ).toEqual(["one", "two"]);
});

it("finds every match where no table is marked", () => {
  document.body.innerHTML = "<section><b id='a'></b><b id='b'></b></section>";
  expect(ownElements(document.body, "b")).toHaveLength(2);
});
