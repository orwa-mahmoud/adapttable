/**
 * A 24px target around the glyph of a chevron button smaller than that. The
 * button keeps its own box, so a host's class still sizes it. The glyph is the
 * decorative element inside the kit's button.
 */
export const CHEVRON_PRESS_AREA = `
  :host ::ng-deep button span[aria-hidden="true"] {
    position: relative;
  }
  :host ::ng-deep button span[aria-hidden="true"]::after {
    content: "";
    position: absolute;
    inset: min(0px, calc((100% - 24px) / 2));
  }
`;
