/**
 * What a feature's clip is: the page's query, the element it is cropped to,
 * and the steps a reader takes on it.
 */
import type { Stage } from "../stage";

/** The steps of one feature's clip, the same for every kit. */
export interface ClipStep {
  /** The selector of the element the clip is cropped to. */
  readonly crop: string;
  /** The page's query, without the `?`. */
  readonly query: string;
  /** The tallest crop in CSS pixels, where the default would cut the clip. */
  readonly maxHeight?: number;
  /** The window, where the feature needs another than the recorder's own. */
  readonly viewport?: { readonly width: number; readonly height: number };
  /** Bring the page to where the clip starts. Not recorded. */
  prepare?(stage: Stage): Promise<void>;
  /** What the clip shows. */
  play(stage: Stage): Promise<void>;
}

/** The kit's table and nothing of the page around it. */
export const BODY = ".mx-demo__body";

/** The table with the page's own controls above it. */
export const DEMO = ".mx-demo";

/** An English page, left to right, on the light theme. */
export const ENGLISH = "locale=en&dir=ltr&theme=light";
