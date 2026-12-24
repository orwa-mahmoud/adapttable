import {
  createRowActionIcons,
  createRowEditIcons,
  pathGlyph,
} from "@adapttable/react/adapter";

import { type IconProps, Svg } from "./svg";

export { ChevronDownIcon } from "./svg";

/** Hopper funnel with a neck — Base UI's Filters glyph. */
export function FiltersIcon({ size = 16 }: Readonly<IconProps>) {
  return (
    <Svg size={size}>
      <path d="M12 3v3" />
      <path d="M5 8h14l-4 6H9L5 8z" />
      <path d="M10 14v6h4v-6" />
    </Svg>
  );
}

/** Page with a folded corner plus a second sheet. */
export const DuplicateRowIcon = /* @__PURE__ */ pathGlyph<IconProps>(
  Svg,
  "M8 7h9v13H8z",
  "M8 7l4-4h5v4",
  "M6 9H5v12h9"
);

/** Can with a handle on the lid. */
export const DeleteRowIcon = /* @__PURE__ */ pathGlyph<IconProps>(
  Svg,
  "M3 7h18",
  "M8 7V3h8v4",
  "M6 7l1 14h10l1-14",
  "M10 11v6M14 11v6"
);

/** Needle pin through a bar. */
export const PinTopIcon = /* @__PURE__ */ pathGlyph<IconProps>(
  Svg,
  "M8 4h8",
  "M9 4v6l3 2 3-2V4",
  "M12 12v8"
);

/** Needle pin through a bar at the bottom. */
export const PinBottomIcon = /* @__PURE__ */ pathGlyph<IconProps>(
  Svg,
  "M8 20h8",
  "M9 20v-6l3-2 3 2v6",
  "M12 12V4"
);

/** Needle pin with a slash. */
export const UnpinRowIcon = /* @__PURE__ */ pathGlyph<IconProps>(
  Svg,
  "M8 4h8",
  "M9 4v6l3 2 3-2V4",
  "M12 12v8",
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
