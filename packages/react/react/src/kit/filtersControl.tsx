/**
 * The toolbar's filters control, drawn once for every kit: the button with the
 * number of active filters, and the popover that opens from it.
 */
import { type ComponentType, type ReactNode, type Ref, useRef } from "react";

import { useFeatureState } from "../features/featureState";
import { FeatureSlot } from "../features/providers";
import { FILTER_POPOVER } from "../features/slotKeys";
import { FILTER_CHIPS_STATE } from "../features/stateKeys";
import { keepFocusAround } from "../overlays/keepFocusNear";
import type { FiltersControlProps } from "./filtersRegion";

/**
 * The button that opens the filters.
 *
 * @public
 */
export interface KitFiltersButtonProps {
  /** The button element, which an anchored popover opens from. */
  readonly elementRef: Ref<HTMLButtonElement>;
  /** Its caption. */
  readonly label: string;
  /** How many filters are on. */
  readonly count: number;
  /** Whether the popover is open; absent when the filters open elsewhere. */
  readonly expanded: boolean | undefined;
  /** Whether the filters are open, wherever they open. */
  readonly open: boolean;
  /** Pressed, before the click: pairs with the popover's outside-press. */
  readonly onPointerDown: () => void;
  /** Toggle the filters. */
  readonly onClick: () => void;
}

/**
 * What a kit hands {@link createFiltersControl}.
 *
 * @public
 */
export interface KitFiltersControl {
  /** The button that opens the filters. */
  readonly FiltersButton: ComponentType<KitFiltersButtonProps>;
  /**
   * How the kit's filters popover finds its trigger: anchored to the
   * button's element, or wrapping the button.
   */
  readonly filtersPopover: "anchor" | "wrap";
}

/**
 * Build a kit's filters control, for its `filters()` feature.
 *
 * @param kit - The kit's button, and how its popover finds it.
 * @returns The filters control component.
 *
 * @public
 */
/* @__NO_SIDE_EFFECTS__ */
export function createFiltersControl({
  FiltersButton,
  filtersPopover,
}: KitFiltersControl): (props: Readonly<FiltersControlProps>) => ReactNode {
  return function FiltersControl(props) {
    const { filtersMode, filtersOpen, labels } = props;
    const anchorRef = useRef<HTMLButtonElement>(null);
    const activeFilterCount =
      useFeatureState(FILTER_CHIPS_STATE)?.activeFilterCount ?? 0;
    if (!props.hasFilters) return null;
    const popover = filtersMode === "popover";
    const button = (
      <FiltersButton
        elementRef={anchorRef}
        label={labels.filters}
        count={activeFilterCount}
        expanded={popover ? filtersOpen : undefined}
        open={filtersOpen}
        onPointerDown={props.onFiltersTriggerPointerDown}
        onClick={props.onToggleFilters}
      />
    );
    if (!popover) return button;
    const overlay = {
      open: filtersOpen,
      onClose: props.onCloseFilters,
      filters: props.filters,
      activeFilterCount,
      // "Clear all" turns itself off once nothing is left to clear.
      onClearFilters: () => {
        keepFocusAround();
        props.onClearFilters();
      },
      labels,
      dir: props.dir,
    };
    if (filtersPopover === "wrap") {
      return (
        <FeatureSlot
          slot={FILTER_POPOVER}
          props={{ ...overlay, children: button }}
        />
      );
    }
    return (
      <>
        {button}
        <FeatureSlot
          slot={FILTER_POPOVER}
          props={{ ...overlay, anchorEl: anchorRef.current }}
        />
      </>
    );
  };
}
