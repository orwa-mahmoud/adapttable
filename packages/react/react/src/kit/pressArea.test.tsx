import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { PressArea } from "./pressArea";

describe("PressArea", () => {
  it("reaches 24 px around a small glyph, hidden from a screen reader", () => {
    expect(
      renderToStaticMarkup(
        <PressArea>
          <svg />
        </PressArea>
      )
    ).toBe(
      '<span style="position:relative;display:inline-flex"><svg></svg>' +
        '<span aria-hidden="true" style="position:absolute;z-index:1;' +
        'inset:min(0px, calc((100% - 24px) / 2))"></span></span>'
    );
  });
});
