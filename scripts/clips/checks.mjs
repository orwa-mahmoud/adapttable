/**
 * What must never be in a clip, checked on the text the clip shows and on
 * the recording itself.
 *
 * A clip is published for good. So the text it shows is read before it is
 * recorded, on the cropped element and on every surface that opens over it,
 * at each step: a path into a home folder, a local address, a key, or an
 * email address that is not one of the demo's own people stops the clip.
 * Text drawn outside those elements, and the value typed into a field, are
 * not read: the approval page is where a person sees the picture itself.
 */

import { unionOf } from "./encode.mjs";

/** The domains of the email addresses in the showcase's own demo data. */
export const DEMO_EMAIL_DOMAINS = Object.freeze([
  "example.com",
  "northwind.io",
]);

/** The shortest recording that can be a clip, in seconds. */
export const MIN_CLIP_SECONDS = 2;

/** The fewest frames a recording of a page that changes can have. */
export const MIN_CLIP_FRAMES = 10;

const CHECKS = [
  {
    pattern: /\/Users\/|\/home\/|[A-Za-z]:\\Users\\/,
    what: "a path into a home folder",
  },
  { pattern: /\blocalhost\b|\b127\.0\.0\.1\b/, what: "a local address" },
  { pattern: /\bsk-[A-Za-z0-9_-]{16,}/, what: "what looks like an API key" },
];

/** What can stand around an address in running text. */
const AROUND_ADDRESS = "<>()[]\"'.,;:!?";

/** A word without the punctuation before and after it, in one pass. */
function bare(word) {
  let start = 0;
  let end = word.length;
  while (start < end && AROUND_ADDRESS.includes(word[start])) start++;
  while (end > start && AROUND_ADDRESS.includes(word[end - 1])) end--;
  return word.slice(start, end);
}

/**
 * The email addresses in a text: every word with one `@` in it and a dotted
 * domain after it.
 *
 * @param {string} text
 * @returns {{ address: string, domain: string }[]}
 */
function addressesIn(text) {
  const found = [];
  for (const word of text.split(/\s/)) {
    const address = bare(word);
    const at = address.indexOf("@");
    if (at < 1 || at !== address.lastIndexOf("@")) continue;
    const domain = address.slice(at + 1).toLowerCase();
    if (domain.includes(".") && !domain.startsWith(".")) {
      found.push({ address, domain });
    }
  }
  return found;
}

/**
 * What is wrong with the text a clip shows.
 *
 * @param {string} text The visible text inside the crop.
 * @param {{ emailDomains?: readonly string[] }} [options]
 * @returns {string[]} One line for each problem.
 */
export function textProblems(text, { emailDomains = DEMO_EMAIL_DOMAINS } = {}) {
  const problems = CHECKS.filter((check) => check.pattern.test(text)).map(
    (check) => `the clip shows ${check.what}`
  );
  const foreign = new Set(
    addressesIn(text)
      .filter((found) => !emailDomains.includes(found.domain))
      .map((found) => found.address)
  );
  for (const address of foreign) {
    problems.push(
      `the clip shows the address ${address}, which is not one of the demo's own`
    );
  }
  return problems;
}

/**
 * What is wrong with a recording as a recording: one that is too short, or
 * has too few frames, shows a page on which nothing happened.
 *
 * @param {{ seconds: number, frames: number }} recording
 * @returns {string[]}
 */
export function recordingProblems({ seconds, frames }) {
  const problems = [];
  if (seconds < MIN_CLIP_SECONDS) {
    problems.push(
      `the recording lasts ${String(seconds)} s, under ${String(MIN_CLIP_SECONDS)} s`
    );
  }
  if (frames < MIN_CLIP_FRAMES) {
    problems.push(
      `the recording has ${String(frames)} frames: the page did not change`
    );
  }
  return problems;
}

/**
 * What is wrong with where a clip's content sits. Content past the left,
 * right or top edge of the window is cut off in every frame. A table taller
 * than the window is not a problem, the clip shows its top; a menu, a panel
 * or a row the clip is about that goes past the bottom edge is one.
 *
 * @param {readonly import("./encode.mjs").Rect[]} boxes Everything the clip
 *   showed, in CSS pixels.
 * @param {readonly import("./encode.mjs").Rect[]} whole What the clip must
 *   show from edge to edge.
 * @param {{ width: number, height: number }} viewport
 * @returns {string[]}
 */
export function cropProblems(boxes, whole, viewport) {
  const problems = [];
  const union = unionOf(boxes);
  const right = union.x + union.width;
  if (union.x < -1 || union.y < -1 || right > viewport.width + 1) {
    problems.push(
      `the clip's content leaves the window: it spans ${String(Math.round(union.x))} to ${String(Math.round(right))} across a window ${String(viewport.width)} wide, from ${String(Math.round(union.y))} down`
    );
  }
  const bottom = Math.max(0, ...whole.map((box) => box.y + box.height));
  if (bottom > viewport.height + 1) {
    problems.push(
      `a surface is cut off at the bottom: it ends at ${String(Math.round(bottom))} in a window ${String(viewport.height)} high`
    );
  }
  return problems;
}
