import {
  createRowActionIcons,
  createRowEditIcons,
  pathGlyph,
} from "@adapttable/react/adapter";
import type { ReactNode } from "react";

interface IconProps {
  size?: number;
}

function Svg({ size = 16, children }: IconProps & { children: ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

/** Funnel / filter icon for the Filters button. */
export const FiltersIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M22 3H2l8 9.46V19l4 2v-8.54L22 3z" />
  </Svg>
);

/** Magnifying-glass search icon for the search field's prefix. */
export const SearchIcon = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="11" cy="11" r="7" />
    <path d="m21 21-4.3-4.3" />
  </Svg>
);

/** Two stacked sheets — Ant Design CopyOutlined-ish. */
export const DuplicateRowIcon = (p: IconProps) => (
  <Svg {...p}>
    <rect x="8" y="8" width="12" height="14" rx="1" />
    <path d="M16 8V5a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v13a1 1 0 0 0 1 1h4" />
  </Svg>
);

/** Outlined trash without inner stripes — Ant Design DeleteOutlined-ish. */
export const DeleteRowIcon = /* @__PURE__ */ pathGlyph<IconProps>(
  Svg,
  "M5 6h14",
  "M10 6V4h4v2",
  "M6 6v13a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1V6"
);

/** Thumbtack — Ant Design PushpinOutlined-ish. */
export const PinTopIcon = /* @__PURE__ */ pathGlyph<IconProps>(
  Svg,
  "M12 17v5",
  "M8 3h8l-1 6 3 3v2H6v-2l3-3z"
);

/** Thumbtack pointing down. */
export const PinBottomIcon = /* @__PURE__ */ pathGlyph<IconProps>(
  Svg,
  "M12 2v5",
  "M8 21h8l-1-6 3-3V10H6v2l3 3z"
);

/** Thumbtack with a slash. */
export const UnpinRowIcon = /* @__PURE__ */ pathGlyph<IconProps>(
  Svg,
  "M12 17v5",
  "M8 3h8l-1 6 3 3v2H6v-2l3-3z",
  "M4 4l16 16"
);

/** Three vertical dots — the row-actions menu trigger. */
export const MoreVerticalIcon = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="12" cy="5" r="1" />
    <circle cx="12" cy="12" r="1" />
    <circle cx="12" cy="19" r="1" />
  </Svg>
);

/** Pencil — the control that opens a row for editing. */
export const EditRowIcon = /* @__PURE__ */ pathGlyph<IconProps>(
  Svg,
  "M4 20h4L18 10a2 2 0 0 0-3-3L5 17v3z",
  "M14 6l4 4"
);

/** Check mark — the row-mode save control. */
export const SaveRowIcon = /* @__PURE__ */ pathGlyph<IconProps>(
  Svg,
  "M4 12.5l5 5L20 6.5"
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
