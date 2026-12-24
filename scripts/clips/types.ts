/**
 * The shapes the recorder's command and its Playwright side pass between
 * them: the plan the command writes, and the result each play writes back.
 */

/** A framework the showcase has kits for. */
export type ClipFramework = "react" | "vue" | "angular";

/** One kit, as `plan.mjs` describes it. */
export interface ClipKit {
  /** Framework and path, `vue/element-plus`. */
  readonly id: string;
  readonly framework: ClipFramework;
  /** The adapter's key in the showcase matrix. */
  readonly key: string;
  /** The kit's URL segment in its framework's demos. */
  readonly path: string;
  readonly label: string;
  readonly pkg: string;
}

/** A rectangle in CSS pixels. */
export interface Rect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** A point of the window, in CSS pixels. */
export interface Point {
  readonly x: number;
  readonly y: number;
}

/** One page to play. */
export interface PlannedPlay {
  readonly kit: ClipKit;
  readonly feature: string;
  /** The page's address in the built showcase. */
  readonly page: string;
  /** The clip to write, or `null` when the play only feeds the tour. */
  readonly clip: {
    readonly version: number;
    readonly outputs: readonly string[];
  } | null;
  /** Seconds of this feature in the kit's tour, or `null`. */
  readonly tourSeconds: number | null;
}

/** How the AI page gets its answers. */
export interface AiPlan {
  /**
   * `replay`: the page connects to a backend that replays saved answers.
   * `record`: the same, and the backend asks a model and saves.
   * `scripted`: the page's own script answers.
   */
  readonly mode: "replay" | "record" | "scripted";
  /** One backend address for each worker; empty when scripted. */
  readonly endpoints: readonly string[];
}

/** What the command asks the Playwright side to do. */
export interface RecordPlan {
  /**
   * `record` writes clips, `dry-run` plays and reports, `answers` plays the
   * AI page once so the backend can save a model's answers.
   */
  readonly mode: "record" | "dry-run" | "answers";
  readonly capture: "screencast" | "screenshots";
  /** The origin the built showcase is served from. */
  readonly baseUrl: string;
  /** The folder the clips are written to. */
  readonly filesDir: string;
  /** The recorder's working folder. */
  readonly workDir: string;
  readonly ai: AiPlan;
  readonly plays: readonly PlannedPlay[];
}

/** One written file. */
export interface WrittenFile {
  readonly bytes: number;
  readonly width: number;
  readonly height: number;
}

/** What one play reports. */
export interface PlayResult {
  readonly kit: string;
  readonly feature: string;
  readonly ok: boolean;
  /** Whether the play was to write the clip, and not only a cut of the tour. */
  readonly forClip: boolean;
  /** The step that failed, when one did. */
  readonly failedStep?: string;
  /** What went wrong, one line each. */
  readonly problems: readonly string[];
  /** The crop the play found, in CSS pixels. */
  readonly crop?: Rect;
  readonly version?: number;
  readonly seconds?: number;
  readonly answers?: "recorded" | "scripted";
  readonly files?: Readonly<Record<string, WrittenFile>>;
  /** The step of the GIF ladder that wrote the GIF. */
  readonly gifStep?: number;
  /** Whether the play wrote its cut of the tour. */
  readonly tourCut?: boolean;
}
