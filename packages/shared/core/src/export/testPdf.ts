/**
 * Reads back what an embedded-font PDF draws, for the tests of core and of the
 * bindings. Exported from no entry point; it reaches no bundle.
 */
import { fontCovering } from "./testFont";

/** A font with a glyph for each printable ASCII character. */
export function latinTestFont(): Uint8Array {
  return fontCovering(Array.from({ length: 95 }, (_, index) => 0x20 + index));
}

/** Latin-1 decode: PDF syntax is ASCII and the binary marker is bytes. */
export function pdfText(bytes: Uint8Array): string {
  return new TextDecoder("latin1").decode(bytes);
}

/** Glyph index to character, read out of the document's `/ToUnicode`. */
function toUnicode(text: string): Map<number, number> {
  const map = new Map<number, number>();
  for (const match of text.matchAll(/<([0-9A-F]{4})> <([0-9A-F]{4})>/g)) {
    map.set(
      Number.parseInt(match[1] ?? "", 16),
      Number.parseInt(match[2] ?? "", 16)
    );
  }
  return map;
}

/**
 * The characters one cell drew, in the order it drew them.
 *
 * @param text - The document, decoded by {@link pdfText}.
 * @param logical - The cell's text as its row holds it.
 * @returns The code points, or `undefined` when no cell holds that text.
 */
export function drawnIn(text: string, logical: string): number[] | undefined {
  const marker = `/Span << /ActualText <FEFF${[...logical]
    .map((ch) =>
      (ch.codePointAt(0) ?? 0).toString(16).toUpperCase().padStart(4, "0")
    )
    .join("")}> >> BDC\n`;
  const at = text.indexOf(marker);
  if (at < 0) return undefined;
  // A header sets its weight before it draws.
  const operand = /<([0-9A-F]*)> Tj/.exec(text.slice(at + marker.length));
  const glyphs = (operand?.[1] ?? "").match(/.{4}/g) ?? [];
  const map = toUnicode(text);
  return glyphs.map((hex) => map.get(Number.parseInt(hex, 16)) ?? 0);
}

/** {@link drawnIn} as a string, for an exported file's first part. */
export function drawnText(part: unknown, logical: string): string | undefined {
  if (!(part instanceof Uint8Array)) throw new Error("expected PDF bytes");
  const drawn = drawnIn(pdfText(part), logical);
  return drawn && String.fromCodePoint(...drawn);
}
