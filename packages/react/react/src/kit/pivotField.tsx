/**
 * One field of the pivot panel: its name, its aggregation, and the three
 * buttons that move it and take it off. A kit hands over the row and the
 * button, and keeps their look.
 */
import type { ComponentType, ReactNode } from "react";

import type { PivotFieldProps } from "../pivot/PivotPanelChrome";

/**
 * The row a kit draws a pivot field in.
 *
 * @public
 */
export interface KitPivotFieldRowProps {
  /** What to call the field. */
  readonly label: string;
  /** The aggregation chooser and the buttons, after the name. */
  readonly children: ReactNode;
  /** Spread onto the row: the public part name. */
  readonly "data-adapttable-part": "pivot-field";
}

/**
 * One of a pivot field's buttons, in the kit's compact button.
 *
 * @public
 */
export interface KitPivotFieldButtonProps {
  /** The accessible name: what the button does, and to which field. */
  readonly "aria-label": string;
  /** The field is already at that end. */
  readonly disabled?: boolean;
  /** Move the field, or take it off. */
  readonly onClick?: () => void;
  /** The glyph. */
  readonly children: ReactNode;
}

/**
 * Build the pivot panel's `Field` slot.
 *
 * @param Row - The kit's row, with the field's name at its start.
 * @param Button - The kit's compact button.
 * @returns The slot.
 *
 * @public
 */
/* @__NO_SIDE_EFFECTS__ */
export function createPivotField(
  Row: ComponentType<KitPivotFieldRowProps>,
  Button: ComponentType<KitPivotFieldButtonProps>
): (props: PivotFieldProps) => ReactNode {
  return function PivotField({
    label,
    onMoveUp,
    onMoveDown,
    onRemove,
    moveUpLabel,
    moveDownLabel,
    removeLabel,
    aggregation,
    ...rest
  }) {
    return (
      <Row label={label} {...rest}>
        {aggregation}
        <Button
          aria-label={`${moveUpLabel}: ${label}`}
          disabled={!onMoveUp}
          onClick={onMoveUp}
        >
          {"↑"}
        </Button>
        <Button
          aria-label={`${moveDownLabel}: ${label}`}
          disabled={!onMoveDown}
          onClick={onMoveDown}
        >
          {"↓"}
        </Button>
        <Button aria-label={`${removeLabel}: ${label}`} onClick={onRemove}>
          {"✕"}
        </Button>
      </Row>
    );
  };
}
