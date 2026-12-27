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

import { now } from "./capture";
import { pulsePointer, raisePointer, showKey } from "./pointer";
import type { AiPlan, ClipKit, Point, Rect } from "./types";

/** How long the pointer takes to reach its target, in milliseconds. */
const GLIDE_MS = 350;

/** The moves one glide is made of. */
const GLIDE_STEPS = 20;

/** The fewest moves a drag is made of, recorded or not. */
const DRAG_STEPS = 6;

/** The pause between two typed characters, in milliseconds. */
const TYPE_DELAY_MS = 45;

/** How far below the top of the window the crop root is scrolled to. */
const ROOT_TOP = 80;

/** The demo of a feature page, and of the AI page. */
const DEMO_ROOTS = ".mx-demo, .ai-demo";

/** A `data-adapttable-part` selector. */
export const partSelector = (name: string): string =>
  `[data-adapttable-part="${name}"]`;

/**
 * One entry of a table, drawn as a table row, as a grid row, or as a phone's
 * card.
 */
const ENTRIES = `tbody tr, [data-row-id], ${partSelector("card")}`;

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

/** In the page: how far an element can still scroll each way, after a frame. */
async function roomToScroll(
  element: Element
): Promise<{ above: number; below: number }> {
  await new Promise(requestAnimationFrame);
  return {
    above: element.scrollTop,
    below: element.scrollHeight - element.clientHeight - element.scrollTop,
  };
}

/** In the page: the boxes of the elements that are drawn and stand still. */
function restingBoxes(elements: Element[]): Rect[] {
  const moves = (element: Element): boolean => {
    for (
      let parent: Element | null = element;
      parent;
      parent = parent.parentElement
    ) {
      const running = parent
        .getAnimations()
        .some(
          (animation) =>
            animation.playState === "running" &&
            animation.effect?.getComputedTiming().iterations !== Infinity
        );
      if (running) return true;
    }
    return false;
  };
  return elements
    .filter((element) => element.checkVisibility() && !moves(element))
    .map((element) => {
      const { x, y, width, height } = element.getBoundingClientRect();
      return { x, y, width, height };
    })
    .filter((box) => box.width > 0 && box.height > 0);
}

/**
 * In the page: whether the middle of an element is what a reader sees there,
 * and not scrolled away or covered.
 */
function isOnTop(element: Element): boolean {
  const box = element.getBoundingClientRect();
  const hit = document.elementFromPoint(
    box.x + box.width / 2,
    box.y + box.height / 2
  );
  return hit !== null && element.contains(hit);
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
   * The boxes among them that the crop never cuts: every surface that
   * opened, and every element a step checked is seen.
   */
  readonly whole: Rect[] = [];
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

  /** A part of the table, by the name every kit gives it. */
  part(name: string, within?: Locator): Locator {
    return (within ?? this.demo).locator(partSelector(name));
  }

  /**
   * A part of a surface that opens outside the table, in a portal: a
   * popover, a drawer, a menu.
   */
  surfacePart(name: string): Locator {
    return this.page.locator(partSelector(name)).filter({ visible: true });
  }

  /**
   * Hide what the page shows after the demo, in its place: a table that gets
   * shorter would otherwise pull the page's own text into the picture. A layer
   * over the page, such as the one a kit draws its popups in, stays.
   */
  async hideRest(): Promise<void> {
    await this.demo.evaluate((demo) => {
      const inFlow = (element: Element): element is HTMLElement =>
        element instanceof HTMLElement &&
        element.offsetHeight > 0 &&
        !["fixed", "absolute"].includes(getComputedStyle(element).position);
      for (
        let element: Element | null = demo;
        element?.parentElement && element.parentElement !== document.body;
        element = element.parentElement
      ) {
        let next = element.nextElementSibling;
        while (next) {
          if (inFlow(next)) next.style.visibility = "hidden";
          next = next.nextElementSibling;
        }
      }
    });
  }

  /** Wait for the page to be ready to record, and put it in place. */
  async ready(): Promise<void> {
    await expect(this.root).toBeVisible();
    await this.checkTable();
    await this.page.evaluate(() => document.fonts.ready.then(() => undefined));
    await this.place();
    const pointer = await this.page.evaluate(
      () => window.adapttableClipPointer !== undefined
    );
    if (!pointer) throw new Error("The clip pointer is not on the page");
    await this.frameRoot();
  }

  /**
   * Put the root just below the site's navigation, which is sticky. The page
   * stays there for the whole clip.
   */
  async place(): Promise<void> {
    await this.root.evaluate((element, top) => {
      window.scrollBy({
        top: element.getBoundingClientRect().top - top,
        behavior: "instant",
      });
    }, ROOT_TOP);
  }

  /** Check that the table holds entries with text in them, and no error. */
  async checkTable(): Promise<void> {
    await expect(
      this.demo
        .locator(ENTRIES)
        .filter({ hasText: /\S/, visible: true })
        .first(),
      "the table shows no rows"
    ).toBeVisible();
    await expect(
      this.part("error").filter({ visible: true }),
      "the table shows an error"
    ).toHaveCount(0);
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
   * Take the crop root's box and those of the open surfaces, as they are
   * now, into the crop, and read what the clip shows at this moment.
   */
  async frameRoot(): Promise<void> {
    const box = await this.root.boundingBox();
    if (box) this.boxes.push(box);
    // Only the play that records nothing decides the crop.
    if (!this.recording) {
      for (const surface of this.surfaces) {
        this.keepWhole(...(await surface.evaluateAll(restingBoxes)));
      }
    }
    await this.readTexts();
  }

  /** Take boxes into the crop that it must hold from edge to edge. */
  private keepWhole(...boxes: readonly Rect[]): void {
    this.boxes.push(...boxes);
    this.whole.push(...boxes);
  }

  /**
   * A surface has opened: wait until it stops moving, take it into the crop
   * and put the pointer back above it.
   */
  async show(surface: Locator): Promise<void> {
    await expect(surface).toBeVisible();
    await this.settle(surface);
    this.keepWhole(await this.boxOf(surface));
    this.surfaces.push(surface);
    await this.readTexts();
    await raisePointer(this.page);
  }

  /**
   * Check that a reader sees an element: it is drawn, not scrolled out of
   * its box and not covered, and the crop holds it.
   */
  async seen(target: Locator): Promise<void> {
    await expect(target).toBeVisible();
    await expect
      .poll(() => target.evaluate(isOnTop), {
        message: `${String(target)} is scrolled away or covered`,
      })
      .toBe(true);
    this.keepWhole(await this.boxOf(target));
  }

  /**
   * Scroll the table smoothly until an element of it is seen, as far as it
   * takes and no further.
   */
  async reveal(target: Locator): Promise<void> {
    await expect(target).toBeVisible();
    await target.evaluate((element) => {
      element.scrollIntoView({
        block: "nearest",
        inline: "nearest",
        behavior: "smooth",
      });
    });
    await this.settle(target);
    await this.seen(target);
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
    await this.moveTo(point);
  }

  /** Take the mouse from where it is to a point, in small eased moves. */
  private async moveTo(point: Point, fewest = 1): Promise<void> {
    const from = this.at;
    const steps = this.recording ? GLIDE_STEPS : fewest;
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
   * Turn the wheel over an element that scrolls, faster with every turn: down
   * for a distance above zero, up for one below it. The page behind it stands
   * still: the first turn waits until nothing covers the element, such as the
   * backdrop of a menu that is fading out, and no turn goes past the rows the
   * element has.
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
    const start = await target.evaluate(roomToScroll);
    for (let turn = 1; turn <= turns; turn++) {
      const { above, below } = await target.evaluate(roomToScroll);
      const by = Math.max(Math.min((distance * turn) / parts, below), -above);
      if (by !== 0) await this.page.mouse.wheel(0, by);
      await this.hold(40);
    }
    await expect
      .poll(async () => (await target.evaluate(roomToScroll)).above, {
        message: "the wheel did not scroll the table",
      })
      .not.toBe(start.above);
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
    await this.moveTo({ x: from.x + by.x, y: from.y + by.y }, DRAG_STEPS);
    await this.hold(150);
    await this.page.mouse.up();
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
