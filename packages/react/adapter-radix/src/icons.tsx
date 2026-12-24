import {
  createRowActionIcons,
  createRowEditIcons,
  pathGlyph,
} from "@adapttable/react/adapter";
import type { ReactNode } from "react";

interface IconProps {
  size?: number;
}

function Svg({
  size = 15,
  children,
}: Readonly<IconProps & { children: ReactNode }>) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 15 15"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="square"
      strokeLinejoin="miter"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

/** Geometric funnel — Radix-sharp corners, not the shared filled path. */
export function FiltersIcon({ size = 15 }: Readonly<IconProps>) {
  return (
    <Svg size={size}>
      <path d="M2 3h11L9 8v4H6V8z" />
    </Svg>
  );
}

/** Offset squares. */
export function DuplicateRowIcon({ size = 15 }: Readonly<IconProps>) {
  return (
    <Svg size={size}>
      <rect x="5.5" y="5.5" width="7" height="7" />
      <path d="M3.5 9.5H2.5V2.5H9.5V3.5" />
    </Svg>
  );
}

/** Angular trash. */
export const DeleteRowIcon = /* @__PURE__ */ pathGlyph<IconProps>(
  Svg,
  "M2.5 4.5h10",
  "M5.5 4.5V3h4v1.5",
  "M4 4.5v8h7v-8"
);

/** Chevron-pin pointing down. */
export const PinTopIcon = /* @__PURE__ */ pathGlyph<IconProps>(
  Svg,
  "M7.5 1.5 11 6H4z",
  "M7.5 6v8"
);

/** Chevron-pin pointing up. */
export const PinBottomIcon = /* @__PURE__ */ pathGlyph<IconProps>(
  Svg,
  "M7.5 13.5 4 9h7z",
  "M7.5 9V1"
);

/** Chevron-pin with a slash. */
export const UnpinRowIcon = /* @__PURE__ */ pathGlyph<IconProps>(
  Svg,
  "M7.5 1.5 11 6H4z",
  "M7.5 6v8",
  "M2 2l11 11"
);

/** Three vertical dots — the row-actions menu trigger. */
export function MoreVerticalIcon({ size = 15 }: Readonly<IconProps>) {
  return (
    <Svg size={size}>
      <circle cx="7.5" cy="3.5" r="1" />
      <circle cx="7.5" cy="7.5" r="1" />
      <circle cx="7.5" cy="11.5" r="1" />
    </Svg>
  );
}

/** Pencil — the control that opens a row for editing. */
export const EditRowIcon = /* @__PURE__ */ pathGlyph<IconProps>(
  Svg,
  "M2.5 12.5h2.5L12 6a1.4 1.4 0 0 0-2-2L3 10.5v2z",
  "M9.5 4.5l2 2"
);

/** Check mark — the row-mode save control. */
export const SaveRowIcon = /* @__PURE__ */ pathGlyph<IconProps>(
  Svg,
  "M3 8l3 3 6-6.5"
);

/** Cross — the row-mode cancel control. */
export const CancelRowIcon = /* @__PURE__ */ pathGlyph<IconProps>(
  Svg,
  "M3.5 3.5l8 8M11.5 3.5l-8 8"
);

/** A row action's glyph: the host's `icon`, else this kit's for its key. */
export const iconForRowAction = /* @__PURE__ */ createRowActionIcons({
  Duplicate: DuplicateRowIcon,
  Delete: DeleteRowIcon,
  PinTop: PinTopIcon,
  PinBottom: PinBottomIcon,
  Unpin: UnpinRowIcon,
});

/** The glyph of a row's edit, save or cancel control, by its part. */
export const iconForRowEditPart = /* @__PURE__ */ createRowEditIcons({
  Edit: EditRowIcon,
  Save: SaveRowIcon,
  Cancel: CancelRowIcon,
});
