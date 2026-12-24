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
  strokeWidth = 1.8,
  children,
}: Readonly<IconProps & { strokeWidth?: number; children: ReactNode }>) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

/** Funnel for the Filters button — same glyph the header trigger uses. */
export function FiltersIcon({ size = 16 }: Readonly<IconProps>) {
  return (
    <Svg size={size}>
      <path d="M3 5h18l-7 8v5l-4 2v-7L3 5Z" />
    </Svg>
  );
}

/** Material-style content copy. */
export function DuplicateRowIcon({ size = 16 }: Readonly<IconProps>) {
  return (
    <Svg size={size}>
      <rect x="9" y="9" width="13" height="13" rx="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </Svg>
  );
}

/** Material-style delete — straight can, lid, no inner stripes. */
export const DeleteRowIcon = /* @__PURE__ */ pathGlyph<IconProps>(
  Svg,
  "M4 7h16",
  "M6 7v12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V7",
  "M9 7V5h6v2"
);

/** Material push-pin pointing down. */
export const PinTopIcon = /* @__PURE__ */ pathGlyph<IconProps>(
  Svg,
  "M16 3c-1 2-2 3.5-4 4.5S8 7 7 5",
  "M7 5l10 10",
  "M12 12v9",
  "M9 15h6"
);

/** Material push-pin pointing up. */
export const PinBottomIcon = /* @__PURE__ */ pathGlyph<IconProps>(
  Svg,
  "M8 21c1-2 2-3.5 4-4.5s4 .5 5 2.5",
  "M17 19L7 9",
  "M12 12V3",
  "M9 9h6"
);

/** Material push-pin with a slash. */
export const UnpinRowIcon = /* @__PURE__ */ pathGlyph<IconProps>(
  Svg,
  "M16 3c-1 2-2 3.5-4 4.5S8 7 7 5",
  "M7 5l10 10",
  "M12 12v9",
  "M9 15h6",
  "M4 4l16 16"
);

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
