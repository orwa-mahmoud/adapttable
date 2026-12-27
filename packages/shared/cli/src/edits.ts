/** Edits to one text: each names a stretch of it and what stands there after. */

/** One replacement, by its place in the text it was read from. */
export interface TextEdit {
  readonly start: number;
  readonly end: number;
  readonly text: string;
}

/** A text after its edits. */
export interface EditedText {
  readonly code: string;
  /** Where an offset of the text that was read stands in {@link code}. */
  readonly at: (offset: number) => number;
}

/** The edits in order, a repeated one once and deletions that meet as one. */
function settled(edits: readonly TextEdit[]): TextEdit[] {
  const ordered = [...edits].sort(
    (left, right) => left.start - right.start || left.end - right.end
  );
  const kept: TextEdit[] = [];
  for (const edit of ordered) {
    const last = kept.at(-1);
    if (last === undefined || edit.start >= last.end) {
      const repeated =
        last?.start === edit.start &&
        last.end === edit.end &&
        last.text === edit.text;
      if (!repeated) kept.push(edit);
      continue;
    }
    if (last.text === "" && edit.text === "") {
      const end = Math.max(last.end, edit.end);
      kept[kept.length - 1] = { start: last.start, end, text: "" };
    }
  }
  return kept;
}

/**
 * Apply edits that were all read from the same text.
 *
 * @param source - The text they were read from.
 * @param edits - The edits, in any order.
 * @returns The text after them, and where each of its offsets went.
 */
export function applyEdits(
  source: string,
  edits: readonly TextEdit[]
): EditedText {
  const ordered = settled(edits);
  let code = "";
  let cursor = 0;
  for (const { start, end, text } of ordered) {
    code += source.slice(cursor, start) + text;
    cursor = end;
  }
  code += source.slice(cursor);
  return {
    code,
    at: (offset) =>
      ordered
        .filter(({ start }) => start <= offset)
        .reduce(
          (moved, { start, end, text }) =>
            moved + text.length - (Math.min(end, offset) - start),
          offset
        ),
  };
}
