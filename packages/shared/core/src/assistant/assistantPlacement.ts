/**
 * Where the floating conversation window sits, and when it stops floating.
 *
 * The window is anchored to the viewport's bottom inline-end corner rather
 * than to the table, because a table can be taller than the screen and an
 * anchor that scrolls away takes the conversation with it. Below the width
 * where a 400px window plus its margins would crowd the table off the
 * screen, the kit's own modal sheet takes over — a deliberate switch, not a
 * panel squeezed until it stops working.
 */

/** Distance from the viewport edges, in px. */
const EDGE = 24;
/** Breathing room kept around the window at every size. */
const MARGIN = 16;
/**
 * The window's intended size before the viewport constrains it.
 *
 * The width is a reading measure, not a share of the screen: a conversation
 * set 900px wide is harder to read than one set 400px wide, so a bigger
 * monitor buys nothing here. Height is the opposite — more of it is more
 * transcript — so it grows with the viewport up to a limit, rather than
 * leaving 880px of empty desk under a short window on a tall screen.
 *
 * The numbers are the ones this kind of surface has settled on: 360–420px
 * across, 60–70% of the viewport tall, and not past ~700px however tall the
 * screen is. Wider reads worse and taller stops being a panel beside the
 * table and starts being a second page.
 */
const WIDTH = 400;
const HEIGHT = 520;
const TALL_HEIGHT = 700;
/**
 * Below this, a floating window would leave the table unusable behind it, so
 * the modal sheet is the honest presentation. Above it there is room for
 * both, which is the whole point of floating.
 */
export const ASSISTANT_FLOATING_MIN_WIDTH = 640;

/**
 * Where a surface is placed, as inline styles.
 *
 * Literal keys and values rather than a string bag, so a binding hands it
 * straight to its own style prop without a cast.
 *
 * @public
 */
export interface TableAssistantPlacement {
  readonly position: "absolute" | "fixed";
  readonly insetBlockEnd: string;
  readonly insetInlineEnd: string;
  readonly inlineSize?: string;
  readonly blockSize?: string;
  readonly zIndex: number;
  readonly display: "flex";
  readonly flexDirection?: "column";
  readonly minHeight?: number;
}

/**
 * Whether a floating request can be honoured at this width.
 *
 * @public
 */
export function assistantFloatingFits(viewportWidth: number): boolean {
  return viewportWidth >= ASSISTANT_FLOATING_MIN_WIDTH;
}

/**
 * The window's placement styles.
 *
 * Sizes are clamped so the window never overflows: on a short laptop screen
 * it gives back height rather than running off the bottom, and on a tall one
 * it takes some of the room it is given instead of leaving it empty. The
 * width does not move, because a wider conversation is a harder one to read.
 *
 * @param contained - Whether it sits inside a container rather than the
 *   viewport.
 * @returns Styles for the kit's surface.
 *
 * @public
 */
export function assistantFloatingStyle(
  contained: boolean
): TableAssistantPlacement {
  return {
    position: contained ? "absolute" : "fixed",
    insetBlockEnd: `calc(${String(EDGE)}px + env(safe-area-inset-bottom, 0px))`,
    insetInlineEnd: `calc(${String(EDGE)}px + env(safe-area-inset-right, 0px))`,
    inlineSize: `min(${String(WIDTH)}px, calc(100% - ${String(MARGIN * 2)}px))`,
    blockSize: `min(max(${String(HEIGHT)}px, 66vh), ${String(TALL_HEIGHT)}px, calc(100% - ${String(EDGE + MARGIN)}px))`,
    // Above sticky headers and pinned cells, below a kit's own modal layer,
    // so a menu opened from the table still lands on top of the window.
    zIndex: 30,
    display: "flex",
    flexDirection: "column",
    minHeight: 0,
  };
}

/**
 * The launcher's resting place: the same corner the window opens into, so
 * opening reads as the button growing into the conversation rather than a
 * panel arriving from somewhere else.
 *
 * @param contained - Whether it sits inside a container rather than the
 *   viewport.
 * @returns Styles for the launcher's anchor.
 *
 * @public
 */
export function assistantLauncherStyle(
  contained: boolean
): TableAssistantPlacement {
  return {
    position: contained ? "absolute" : "fixed",
    insetBlockEnd: `calc(${String(EDGE)}px + env(safe-area-inset-bottom, 0px))`,
    insetInlineEnd: `calc(${String(EDGE)}px + env(safe-area-inset-right, 0px))`,
    zIndex: 30,
    display: "flex",
  };
}

/**
 * The inline styles of a control the assistant floats over the page.
 *
 * @public
 */
export type TableAssistantControlStyle = Readonly<{
  inlineSize: string;
  blockSize: string;
  minInlineSize: string;
  margin: number;
  padding: number;
  boxSizing: "border-box";
  borderRadius: string;
  display: "inline-flex";
  alignItems: "center";
  justifyContent: "center";
}>;

/** The launcher's edge: easy to hit without aiming, small beside a table. */
const LAUNCHER_SIZE = "56px";
const LAUNCHER_BUTTON_STYLE: TableAssistantControlStyle = {
  inlineSize: LAUNCHER_SIZE,
  blockSize: LAUNCHER_SIZE,
  minInlineSize: LAUNCHER_SIZE,
  margin: 0,
  padding: 0,
  boxSizing: "border-box",
  borderRadius: "50%",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
};

/**
 * The shape of one assistant button: the launcher is round and hand-sized in
 * every kit, and every other button keeps the kit's own shape.
 *
 * @param part - The button's `data-adapttable-part`.
 * @returns Inline styles for the kit's button, or `undefined`.
 *
 * @public
 */
export function assistantButtonStyle(
  part: string
): TableAssistantControlStyle | undefined {
  return part === "assistant-launcher" ? LAUNCHER_BUTTON_STYLE : undefined;
}

/**
 * The launcher's mark fills its button whatever text size the kit gives a
 * button: a speaker's mark is 1.9em across.
 *
 * @public
 */
export const ASSISTANT_LAUNCHER_MARK_STYLE: {
  readonly display: "flex";
  readonly position: "relative";
  readonly fontSize: string;
} = /* @__PURE__ */ launcherMarkStyle();

function launcherMarkStyle(): typeof ASSISTANT_LAUNCHER_MARK_STYLE {
  return {
    display: "flex",
    position: "relative",
    fontSize: `calc(${LAUNCHER_SIZE} / 1.9)`,
  };
}

/**
 * The dot that says a change waits for an answer: on the mark's corner, so
 * the mark stays in the middle of its button.
 *
 * @public
 */
export const ASSISTANT_LAUNCHER_WAITING_STYLE: {
  readonly position: "absolute";
  readonly insetBlockStart: number;
  readonly insetInlineEnd: number;
  readonly fontSize: string;
  readonly lineHeight: number;
} = {
  position: "absolute",
  insetBlockStart: 0,
  insetInlineEnd: 0,
  fontSize: "1.75rem",
  lineHeight: 0.6,
};
