/**
 * Some features draw a kit's own control, so a kit's table takes them from the
 * kit: the binding's factory of the same name draws none.
 */
import type { Framework } from "../detect";
import { importEdits, type ImportMoves } from "../importMigration";
import { afterBracket } from "../sourceText";
import type { MigrationStep, OpenUsage } from "../steps";
import { readTables, SCOPE } from "../tables";

/** The kit entry that serves each such feature, by framework. */
const KIT_FEATURES: Readonly<
  Partial<Record<Framework, Readonly<Record<string, string>>>>
> = {
  angular: { bulkActions: "bulk-actions", selection: "selection" },
};

/** The options of a hand-made feature that stand for a kit's own. */
const PATCHED: Readonly<Record<string, string>> = {
  selectable: "selection",
  bulkActions: "bulkActions",
};
const HAND_MADE = /(?<![\w$.])feature\s*(?:<[^()]*>)?\(/g;

export const kitFeatures: MigrationStep = (host) => {
  const { tables, imports, file, markups } = readTables(host);
  const kit = tables.find((table) => table.kit)?.kit;
  const entries = kit && KIT_FEATURES[kit.framework];
  const [own] = markups;
  if (!own || !entries) return { edits: [], open: [] };
  const isOneKit = tables.every((table) => table.kit === kit);
  const binding = `${SCOPE}${kit.framework}/features`;
  const routes = Object.fromEntries(
    Object.entries(entries).map(([name, entry]) => [
      name,
      `${kit.adapter}/${entry}`,
    ])
  );
  const moves: ImportMoves = { redirects: {}, routes: { [binding]: routes } };
  const edits = isOneKit
    ? importEdits(file.source, moves).filter(({ moved }) => moved > 0)
    : [];

  const open: OpenUsage[] = [];
  const takesFeature = imports.some(
    ({ from, names }) =>
      from.startsWith(SCOPE) &&
      names.some(({ imported }) => imported === "feature")
  );
  const calls = takesFeature ? file.code.matchAll(HAND_MADE) : [];
  for (const { index, 0: call } of calls) {
    const opens = index + call.length - 1;
    const patch = file.code.slice(opens, afterBracket(file.code, opens));
    for (const [option, feature] of Object.entries(PATCHED)) {
      if (!new RegExp(String.raw`[{,]\s*${option}\b`).test(patch)) continue;
      open.push({
        at: index,
        message: `A feature() that sets ${option} draws no checkbox. Compose ${feature}() from ${kit.adapter}/${entries[feature] ?? feature} in its place.`,
      });
    }
  }
  return {
    edits: edits.map(({ start, end, text }) => ({
      markup: own,
      edit: { start, end, text },
    })),
    open,
  };
};
