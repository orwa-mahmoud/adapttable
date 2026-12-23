/**
 * The stage a feature's steps are played on.
 *
 * A step file says what a reader does on the page: click this, type that,
 * press a key. The stage does it the way a clip needs it done: the pointer
 * glides to its target before it acts, a key press shows the key's name,
 * every surface that opens is added to the crop and waited on until it stops
 * moving, and pauses are kept only while the recording runs.
 */
import { expect, type Locator, type Page } from "@playwright/test";

import { angularPart } from "../../e2e/angular-kit";
import { now } from "./capture";
import { pulsePointer, raisePointer, showKey } from "./pointer";
import type { AiPlan, ClipKit, Point, Rect } from "./types";

/** How long the pointer takes to reach its target, in milliseconds. */
const GLIDE_MS = 350;

/** The moves one glide is made of. */
const GLIDE_STEPS = 20;

/** The pause between two typed characters, in milliseconds. */
const TYPE_DELAY_MS = 45;

/** How far below the top of the window the crop root is scrolled to. */
const ROOT_TOP = 80;

/** The demo of a feature page, and of the AI page. */
const DEMO_ROOTS = ".mx-demo, .ai-demo";

/** A `data-adapttable-part` selector. */
export const partSelector = (name: string): string =>
  `[data-adapttable-part="${name}"]`;

/** Ease in and out, 0 to 1. */
const ease = (t: number): number =>
  t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;

/** What a stage is built with. */
export interface StageOptions {
  readonly page: Page;
  readonly kit: ClipKit;
  /** Whether frames are being taken: pauses are real only then. */
  readonly recording: boolean;
  /** The selector of the element the clip is cropped to. */
  readonly cropRoot: string;
  readonly ai: AiPlan;
  /** The backend address of this worker, when the AI page connects to one. */
  readonly aiEndpoint: string | null;
}

/** In the page: whether an element has kept its place and nothing moves it. */
async function standsStill(element: Element): Promise<boolean> {
  const place = (): string => {
    const { x, y, width, height } = element.getBoundingClientRect();
    return [x, y, width, height].join(" ");
  };
  const before = place();
  for (let frame = 0; frame < 3; frame++) {
    await new Promise(requestAnimationFrame);
    if (place() !== before) return false;
  }
  const moves = (animation: Animation): boolean =>
    animation.playState === "running" &&
    animation.effect?.getComputedTiming().iterations !== Infinity;
  for (
    let parent: Element | null = element;
    parent;
    parent = parent.parentElement
  ) {
    if (parent.getAnimations().some(moves)) return false;
  }
  return true;
}

/** In the page: how far an element can still scroll down, after a frame. */
async function roomBelow(element: Element): Promise<number> {
  await new Promise(requestAnimationFrame);
  return element.scrollHeight - element.clientHeight - element.scrollTop;
}

export class Stage {
  readonly page: Page;
  readonly kit: ClipKit;
  readonly recording: boolean;
  readonly ai: AiPlan;
  readonly aiEndpoint: string | null;
  /** The element the clip is cropped to. */
  readonly root: Locator;
  /** The demo on the page: the scope every part is looked up in. */
  readonly demo: Locator;
  /** Every box the clip has shown so far: the crop is their union. */
  readonly boxes: Rect[] = [];
  /**
   * The text the clip has shown: the crop root and every surface that
   * opened, as they read at each step of the play that records nothing.
   */
  readonly texts = new Set<string>();
  /** Moments a step named, on the recorder's clock. */
  readonly marks = new Map<string, number>();
  /** The step being played, for the report of a failure. */
  currentStep = "open the page";
  private at: Point = { x: 0, y: 0 };
  /** The surfaces that have opened, which stay in the crop to the end. */
  private readonly surfaces: Locator[] = [];

  constructor(options: StageOptions) {
    this.page = options.page;
    this.kit = options.kit;
    this.recording = options.recording;
    this.ai = options.ai;
    this.aiEndpoint = options.aiEndpoint;
    this.root = options.page.locator(options.cropRoot).first();
    this.demo = options.page.locator(DEMO_ROOTS).first();
  }

  /** Name the step that starts now, and take the root's box into the crop. */
  async step(name: string): Promise<void> {
    await this.frameRoot();
    this.currentStep = name;
  }

  /**
   * A part of the table. On an Angular kit that keeps a part under its own
   * hook, or has none, the kit's own lookup finds it.
   */
  part(name: string, within?: Locator): Locator {
    if (this.kit.framework === "angular") {
      return angularPart(this.kit, this.page, name, within ?? this.demo);
    }
    return (within ?? this.demo).locator(partSelector(name));
  }

  /**
   * A part of a surface that opens outside the table, in a portal: a
   * popover, a drawer, a menu.
   */
  surfacePart(name: string): Locator {
    if (this.kit.framework === "angular") {
      return angularPart(this.kit, this.page, name).filter({ visible: true });
    }
    return this.page.locator(partSelector(name)).filter({ visible: true });
  }

  /** Wait for the page to be ready to record, and put it in place. */
  async ready(): Promise<void> {
    await expect(this.root).toBeVisible();
    await this.page.evaluate(() => document.fonts.ready.then(() => undefined));
    // The site's navigation is sticky: the root sits just below it, and the
    // page stays where it is for the whole clip.
    await this.root.evaluate((element, top) => {
      window.scrollBy({
        top: element.getBoundingClientRect().top - top,
        behavior: "instant",
      });
    }, ROOT_TOP);
    const pointer = await this.page.evaluate(
      () => window.adapttableClipPointer !== undefined
    );
    if (!pointer) throw new Error("The clip pointer is not on the page");
    await this.frameRoot();
  }

  /** Put the pointer at its starting place, beside the table's corner. */
  async resetPointer(): Promise<void> {
    const box = await this.boxOf(this.root);
    const viewport = this.page.viewportSize();
    const start = {
      x: Math.min(box.x + box.width * 0.72, (viewport?.width ?? box.width) - 8),
      y: Math.min(box.y + 28, (viewport?.height ?? box.height) - 8),
    };
    await this.page.mouse.move(start.x, start.y);
    this.at = start;
    await raisePointer(this.page);
  }

  /**
   * Take the crop root's box, as it is now, into the crop, and read what the
   * clip shows at this moment.
   */
  async frameRoot(): Promise<void> {
    const box = await this.root.boundingBox();
    if (box) this.boxes.push(box);
    await this.readTexts();
  }

  /**
   * A surface has opened: wait until it stops moving, take it into the crop
   * and put the pointer back above it.
   */
  async show(surface: Locator): Promise<void> {
    await expect(surface).toBeVisible();
    await this.settle(surface);
    this.boxes.push(await this.boxOf(surface));
    this.surfaces.push(surface);
    await this.readTexts();
    await raisePointer(this.page);
  }

  /**
   * Keep the text the crop root and every surface opened so far show now. A
   * surface that has closed again has nothing visible and adds nothing.
   *
   * Only the play that records nothing reads: its findings decide whether
   * the page is recorded at all, and a read during the recorded play would
   * stand in the clip as a pause.
   */
  private async readTexts(): Promise<void> {
    if (this.recording) return;
    for (const target of [this.root, ...this.surfaces]) {
      const shown = await target.evaluateAll((elements) =>
        elements
          .filter(
            (element): element is HTMLElement =>
              element instanceof HTMLElement && element.checkVisibility()
          )
          .map((element) => element.innerText)
      );
      for (const text of shown) this.texts.add(text);
    }
  }

  /**
   * Wait until an element stands still: no finite animation runs on it or
   * above it, and its box is the same for three frames. Some kits draw a
   * surface first and put it beside its button in a later frame.
   */
  async settle(target: Locator): Promise<void> {
    await expect.poll(() => target.evaluate(standsStill)).toBe(true);
  }

  /** The box of a visible element; an error names what has none. */
  async boxOf(target: Locator): Promise<Rect> {
    await expect(target).toBeVisible();
    const box = await target.boundingBox();
    if (!box) throw new Error(`No box for ${String(target)}`);
    return box;
  }

  /**
   * Where the pointer lands on a target: its centre. A control a kit hides
   * behind its own drawing (a native checkbox of no size) is reached through
   * the nearest ancestor that has a size.
   */
  private async aim(target: Locator): Promise<Point> {
    return target.evaluate((element) => {
      let sized: Element = element;
      let box = sized.getBoundingClientRect();
      while (sized.parentElement && (box.width < 4 || box.height < 4)) {
        sized = sized.parentElement;
        box = sized.getBoundingClientRect();
      }
      // Only a target outside the window moves the page.
      sized.scrollIntoView({ block: "nearest", behavior: "instant" });
      box = sized.getBoundingClientRect();
      return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    });
  }

  /** Move the pointer to a point, eased, as a hand does. */
  async glideTo(point: Point): Promise<void> {
    await raisePointer(this.page);
    const from = this.at;
    const steps = this.recording ? GLIDE_STEPS : 1;
    for (let index = 1; index <= steps; index++) {
      const t = ease(index / steps);
      await this.page.mouse.move(
        from.x + (point.x - from.x) * t,
        from.y + (point.y - from.y) * t
      );
      if (this.recording) await this.page.waitForTimeout(GLIDE_MS / steps);
    }
    this.at = point;
  }

  /** Move the pointer onto an element. */
  async glide(target: Locator): Promise<void> {
    await this.glideTo(await this.aim(target));
  }

  /** Move to an element, then click it. */
  async click(
    target: Locator,
    options: { force?: boolean } = {}
  ): Promise<void> {
    await this.glide(target);
    await target.click(options);
  }

  /** Move to an element, then double-click it. */
  async doubleClick(target: Locator): Promise<void> {
    await this.glide(target);
    await target.dblclick();
  }

  /**
   * Move to a control and press it from the keyboard, which works on every
   * kit's checkbox and switch, whatever it is drawn with. The pointer shows
   * the ring of a click, since that is what a reader would do.
   */
  async pressOn(target: Locator, key = "Space"): Promise<void> {
    await this.glide(target);
    await target.focus();
    await pulsePointer(this.page);
    await this.page.keyboard.press(key);
  }

  /** Click a field and type into it, one key at a time. */
  async type(
    target: Locator,
    text: string,
    options: { replace?: boolean } = {}
  ): Promise<void> {
    await this.click(target);
    await this.typeKeys(text, options);
  }

  /** Type into whatever has the focus, one key at a time. */
  async typeKeys(
    text: string,
    options: { replace?: boolean } = {}
  ): Promise<void> {
    if (options.replace) await this.page.keyboard.press("ControlOrMeta+A");
    await this.page.keyboard.type(text, {
      delay: this.recording ? TYPE_DELAY_MS : 0,
    });
  }

  /**
   * Turn the wheel over an element that scrolls, faster with every turn. The
   * page behind it stands still: the first turn waits until nothing covers
   * the element, such as the backdrop of a menu that is fading out, and no
   * turn goes past the rows the element has.
   */
  async wheel(target: Locator, distance: number, turns = 12): Promise<void> {
    await this.glide(target);
    await expect
      .poll(() =>
        target.evaluate(
          (element, { x, y }) =>
            element.contains(document.elementFromPoint(x, y)),
          this.at
        )
      )
      .toBe(true);
    // Turn k is k parts of the whole: the turns add up to the distance.
    const parts = (turns * (turns + 1)) / 2;
    for (let turn = 1; turn <= turns; turn++) {
      const room = await target.evaluate(roomBelow);
      const by = Math.min((distance * turn) / parts, room);
      if (by > 0) await this.page.mouse.wheel(0, by);
      await this.hold(40);
    }
  }

  /** Press a key, with its name shown beside the pointer. */
  async press(key: string, label = key): Promise<void> {
    await showKey(this.page, label);
    await this.hold(180);
    await this.page.keyboard.press(key);
  }

  /** Drag from the middle of an element by an offset. */
  async drag(target: Locator, by: Point): Promise<void> {
    await this.glide(target);
    const from = this.at;
    await this.page.mouse.down();
    await this.page.mouse.move(from.x + by.x, from.y + by.y, { steps: 12 });
    await this.hold(150);
    await this.page.mouse.up();
    this.at = { x: from.x + by.x, y: from.y + by.y };
  }

  /** Let the picture stand, while it is being recorded. */
  async hold(ms: number): Promise<void> {
    if (this.recording) await this.page.waitForTimeout(ms);
  }

  /**
   * Name this moment: `poster` is the frame a video shows before it plays,
   * `tour` the start of this feature's cut of the kit's tour.
   */
  mark(name: "poster" | "tour"): void {
    this.marks.set(name, now());
  }
}
