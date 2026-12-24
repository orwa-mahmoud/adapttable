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
  size = 16,
  children,
}: Readonly<IconProps & { children: ReactNode }>) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

/** Sliders with knobs — Chakra's Filters glyph, not a copied funnel. */
export function FiltersIcon({ size = 16 }: Readonly<IconProps>) {
  return (
    <Svg size={size}>
      <path d="M4 8h16" />
      <circle cx="8" cy="8" r="2.5" />
      <path d="M4 16h16" />
      <circle cx="16" cy="16" r="2.5" />
    </Svg>
  );
}

/** Overlapping rounded cards. */
export function DuplicateRowIcon({ size = 16 }: Readonly<IconProps>) {
  return (
    <Svg size={size}>
      <rect x="7" y="7" width="13" height="13" rx="3" />
      <path d="M7 16H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v2" />
    </Svg>
  );
}

/** Rounded trash. */
export const DeleteRowIcon = /* @__PURE__ */ pathGlyph<IconProps>(
  Svg,
  "M4 8h16",
  "M9 4h6",
  "M7 8v11a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2V8",
  "M10 12v5M14 12v5"
);

/** Rounded pin head with a stem. */
export function PinTopIcon({ size = 16 }: Readonly<IconProps>) {
  return (
    <Svg size={size}>
      <circle cx="12" cy="8" r="5" />
      <path d="M12 13v8" />
    </Svg>
  );
}

/** Pin head at the bottom. */
export function PinBottomIcon({ size = 16 }: Readonly<IconProps>) {
  return (
    <Svg size={size}>
      <circle cx="12" cy="16" r="5" />
      <path d="M12 11V3" />
    </Svg>
  );
}

/** Pin with a slash. */
export function UnpinRowIcon({ size = 16 }: Readonly<IconProps>) {
  return (
    <Svg size={size}>
      <circle cx="12" cy="8" r="5" />
      <path d="M12 13v8" />
      <path d="M4 4l16 16" />
    </Svg>
  );
}

/** Three vertical dots — the row-actions menu trigger. */
export function MoreVerticalIcon({ size = 16 }: Readonly<IconProps>) {
  return (
    <Svg size={size}>
      <circle cx="12" cy="5" r="1" />
      <circle cx="12" cy="12" r="1" />
      <circle cx="12" cy="19" r="1" />
    </Svg>
  );
}

/** Pencil — the control that opens a row for editing. */
export const EditRowIcon = /* @__PURE__ */ pathGlyph<IconProps>(
  Svg,
  "M4 20h4L18.5 9.5a2.1 2.1 0 0 0-3-3L5 17v3z",
  "M13.5 6.5l4 4"
);

/** Check mark — the row-mode save control. */
export const SaveRowIcon = /* @__PURE__ */ pathGlyph<IconProps>(
  Svg,
  "M5 12.5l4.5 4.5L19 7.5"
);

/** Cross — the row-mode cancel control. */
export const CancelRowIcon = /* @__PURE__ */ pathGlyph<IconProps>(
  Svg,
  "M6 6l12 12M18 6L6 18"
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
