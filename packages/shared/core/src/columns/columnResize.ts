import { BASE_LABELS } from "../labelGroups/baseLabels";
import { isRtlElement } from "../layout/writingDirection";
import { measureColumnWidth } from "./autoSizeColumns";
import type { ColumnKeyAnnouncer } from "./columnAnnouncement";
import { MAX_COLUMN_WIDTH, MIN_COLUMN_WIDTH } from "./widthBounds";

export { MAX_COLUMN_WIDTH } from "./widthBounds";
export { MIN_COLUMN_WIDTH };
/** Keyboard resize step (px) per arrow press. */
export const COLUMN_RESIZE_STEP = 16;

/**
 * Props for a column-resize handle element. Modeled as a `button` (a focusable
 * `separator`/splitter would require `aria-valuenow/min/max`); ArrowLeft/Right
 * resize it for keyboard users.
 *
 * @public
 */
export interface ColumnResizeHandleProps {
  /** ARIA role for the element. */
  role: "button";
  /** Tab order for the element. */
  tabIndex: 0;
  /** The handle's accessible name, naming the column it resizes. */
  "aria-label": string;
  /** Starts the drag. */
  onPointerDown(event: ResizePointerEventLike): void;
  /** Handles the keys this control owns. */
  onKeyDown(event: ResizeKeyEventLike): void;
  /** Double-click sizes the column to its content, as every grid does. */
  onDoubleClick(event: ResizeHandleEventLike): void;
}

/**
 * As much of an event on a resize handle as the handle reads. A DOM event and
 * every framework's wrapper around one satisfy it.
 *
 * @public
 */
export interface ResizeHandleEventLike {
  /** The handle the listener is bound to. */
  readonly currentTarget: HTMLElement;
}

/**
 * As much of a pointer press on a resize handle as the drag reads.
 *
 * @public
 */
export interface ResizePointerEventLike extends ResizeHandleEventLike {
  /** Where the drag starts. */
  readonly clientX: number;
  /** Keep the press from selecting text. */
  preventDefault(): void;
  /** Keep the press from reaching the header's own handlers. */
  stopPropagation(): void;
}

/**
 * As much of a key press on a resize handle as the handle reads.
 *
 * @public
 */
export interface ResizeKeyEventLike extends ResizeHandleEventLike {
  /** The key pressed, as `KeyboardEvent.key` names it. */
  readonly key: string;
  /** Keep the arrow from scrolling the page. */
  preventDefault(): void;
}

/** Ownership for a resize handle and any drag it starts. @public */
export interface ColumnResizeHandleOptions {
  /** Cancels listeners and pending writes; an aborted handle stays inert. */
  readonly signal?: AbortSignal;
  /** Says the new width after an arrow key. */
  readonly announce?: ColumnKeyAnnouncer;
}

/** Current rendered width of the resize handle's owning header cell. */
function cellWidth(handle: HTMLElement): number {
  const cell = handle.closest("th,td");
  return cell ? cell.getBoundingClientRect().width : MIN_COLUMN_WIDTH;
}

/**
 * Whether the handle sits in a right-to-left context. The handle renders at
 * the column's inline-end (the visual LEFT edge in RTL), so the physical drag
 * delta and the Arrow keys must flip to keep "drag/press outward = wider".
 * Prefers an explicit `[dir]` ancestor (what the adapters set on the root),
 * falling back to the resolved CSS `direction` for theme-only RTL.
 */
function isRtl(handle: HTMLElement): boolean {
  return isRtlElement(handle);
}

/**
 * Build the props for a column-resize handle. Pointer drag resizes live; arrow
 * keys nudge by `COLUMN_RESIZE_STEP` for keyboard a11y. Width is measured
 * from the live cell, so columns need no preset width to be resizable.
 *
 * @param key - Column key being resized.
 * @param setWidth - Layout mutator that persists the new width.
 * @param label - Accessible label for the handle.
 *
 * @public
 */
export function columnResizeHandleProps(
  key: string,
  setWidth: (key: string, width: number) => void,
  label: string,
  options: ColumnResizeHandleOptions = {}
): ColumnResizeHandleProps {
  return {
    role: "button",
    tabIndex: 0,
    "aria-label": label,
    onDoubleClick: (event) => {
      if (options.signal?.aborted) return;
      // Measure from the table the handle is in, so this needs no wiring: the
      // cells carry their column key and the browser has already laid them out.
      const width = measureColumnWidth(
        event.currentTarget.closest("table") ??
          event.currentTarget.ownerDocument.body,
        key
      );
      if (width !== null) setWidth(key, width);
    },
    onPointerDown: (event) => {
      if (options.signal?.aborted) return;
      const ownerDocument = event.currentTarget.ownerDocument ?? document;
      event.preventDefault();
      event.stopPropagation();
      const startX = event.clientX;
      const startWidth = cellWidth(event.currentTarget);
      const rtl = isRtl(event.currentTarget);
      // Coalesce pointer moves to one width commit per animation frame —
      // every commit re-renders the table (and may write the URL), and a
      // drag emits far more moves than frames.
      let frame = 0;
      let lastX = startX;
      let ended = false;
      const commit = () => {
        frame = 0;
        if (ended || options.signal?.aborted) return;
        const delta = rtl ? startX - lastX : lastX - startX;
        setWidth(key, Math.max(MIN_COLUMN_WIDTH, startWidth + delta));
      };
      const onMove = (e: globalThis.PointerEvent) => {
        if (ended || options.signal?.aborted) return;
        lastX = e.clientX;
        frame ||= globalThis.requestAnimationFrame(commit);
      };
      // `pointercancel` fires instead of `pointerup` when the browser takes
      // over the gesture (touch scroll, alt-tab mid-drag) — clean up on both
      // or the column keeps resizing with every later pointer move.
      const detach = () => {
        ownerDocument.removeEventListener("pointermove", onMove);
        ownerDocument.removeEventListener("pointerup", onUp);
        ownerDocument.removeEventListener("pointercancel", onUp);
        options.signal?.removeEventListener("abort", onAbort);
      };
      const onAbort = () => {
        if (ended) return;
        ended = true;
        if (frame) globalThis.cancelAnimationFrame(frame);
        frame = 0;
        detach();
      };
      const onUp = () => {
        if (ended) return;
        if (frame) {
          globalThis.cancelAnimationFrame(frame);
          frame = 0;
          commit();
        }
        ended = true;
        detach();
      };
      ownerDocument.addEventListener("pointermove", onMove);
      ownerDocument.addEventListener("pointerup", onUp);
      ownerDocument.addEventListener("pointercancel", onUp);
      options.signal?.addEventListener("abort", onAbort, { once: true });
    },
    onKeyDown: (event) => {
      if (options.signal?.aborted) return;
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      event.preventDefault();
      const current = cellWidth(event.currentTarget);
      // The handle is at the inline-end edge: in LTR that's the right, so
      // ArrowRight widens; in RTL it's the left, so ArrowLeft widens.
      const widen =
        event.key === (isRtl(event.currentTarget) ? "ArrowLeft" : "ArrowRight");
      const delta = widen ? COLUMN_RESIZE_STEP : -COLUMN_RESIZE_STEP;
      const width = Math.max(MIN_COLUMN_WIDTH, current + delta);
      setWidth(key, width);
      const { announce } = options;
      if (!announce) return;
      const { column, labels } = announce;
      announce.say(
        (labels.columnResized ?? BASE_LABELS.columnResized)({
          column,
          width: Math.round(Math.min(MAX_COLUMN_WIDTH, width)),
        })
      );
    },
  };
}
