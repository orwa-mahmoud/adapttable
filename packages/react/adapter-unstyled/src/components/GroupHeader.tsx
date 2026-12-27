/** Group rows and cards, drawn by the binding with native elements. */
import {
  createGroupHeader,
  ExpandChevron,
  type KitCheckboxProps,
  type KitGroupCardProps,
  type KitGroupLook,
  type KitGroupTextProps,
  type KitGroupToggleProps,
  PressArea,
  useMobileTarget,
} from "@adapttable/react/adapter";
import type { CSSProperties } from "react";

import { useClassNames, useClassOfPart } from "./classNamesContext";
import { Cell, Row } from "./DesktopTable";
import { GroupMoreButton } from "./kitControls";
import { Checkbox as NativeCheckbox } from "./kitPrimitives";

/** The chevron draws at this size whatever type the button inherits. */
const CHEVRON: CSSProperties = { display: "inline-flex", fontSize: 14 };

/** A native button with a chevron that turns as the group opens. */
function Toggle({ expanded, label, onToggle }: Readonly<KitGroupToggleProps>) {
  return (
    <button
      type="button"
      data-adapttable-part="group-toggle"
      aria-expanded={expanded}
      aria-label={label}
      className={useClassNames().groupToggle}
      // A touch target in a group card; the host's size in the table.
      style={useMobileTarget()}
      onClick={onToggle}
    >
      <span style={CHEVRON}>
        <PressArea>
          <ExpandChevron open={expanded} />
        </PressArea>
      </span>
    </button>
  );
}

/** Muted text where no class says how it looks: a class picks its own colour. */
const MUTED: CSSProperties = { opacity: 0.65 };
const AT_END: CSSProperties = { marginInlineStart: "auto" };

/** Inline text; the count and a subtotal's caption are muted. */
function Text({ kind, style, ...rest }: Readonly<KitGroupTextProps>) {
  const classNames = useClassNames();
  if (kind === "count" || kind === "caption")
    return (
      <span
        className={classNames.groupCount}
        style={classNames.groupCount ? style : { ...MUTED, ...style }}
        {...rest}
      />
    );
  if (kind === "aggregate")
    return (
      <span
        className={classNames.groupAggregate}
        style={{ ...AT_END, ...style }}
        {...rest}
      />
    );
  return <span className={classNames.groupLabel} style={style} {...rest} />;
}

/** The group's select-all, with the class of its part. */
function Checkbox(props: Readonly<KitCheckboxProps>) {
  return (
    <NativeCheckbox
      className={useClassOfPart(props["data-adapttable-part"])}
      {...props}
    />
  );
}

const SEMIBOLD: CSSProperties = { fontWeight: 600 };

function Card({
  compact: _compact,
  head,
  aggregates,
  ...data
}: Readonly<KitGroupCardProps>) {
  return (
    <div {...data} className={useClassNames().groupCard} style={SEMIBOLD}>
      {head}
      {aggregates}
    </div>
  );
}

const LINE: CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  gap: 8,
};

const LOOK: KitGroupLook = {
  row: {},
  labelCell: SEMIBOLD,
  head: { ...LINE, width: "100%" },
  cardHead: LINE,
  cardAggregate: { display: "flex", gap: 8, marginTop: 4 },
};

const useLook = (): KitGroupLook => LOOK;

export const { GroupHeaderRow, GroupHeaderCard } =
  /* @__PURE__ */ createGroupHeader({
    Row,
    Cell,
    Checkbox,
    Toggle,
    Text,
    Card,
    MoreButton: GroupMoreButton,
    useLook,
  });
