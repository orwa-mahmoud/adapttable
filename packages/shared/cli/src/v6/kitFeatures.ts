/**
 * Some features draw a kit's own control, so a kit's table takes them from the
 * kit: the binding's factory of the same name draws none.
 */
import type { Framework } from "../detect";
import { importEdits, type ImportMoves } from "../importMigration";
import { afterBracket } from "../sourceText";
import type { MigrationStep, OpenUsage, StepResult } from "../steps";
import { type HostFile, type KitImport, kitsOf, SCOPE } from "../tables";

/** The kit entry that serves each such feature, by framework. */
const KIT_FEATURES: Readonly<
  Record<Framework, Readonly<Record<string, string>>>
> = {
  react: { rowActions: "row-actions", rowPinning: "row-pinning" },
  angular: { bulkActions: "bulk-actions", selection: "selection" },
  vue: { bulkActions: "bulk-actions", selection: "selection" },
};

/** The options of a hand-made feature that stand for a kit's own. */
const PATCHED: Readonly<Record<string, string>> = {
  selectable: "selection",
  selectedIds: "selection",
  onSelectionChange: "selection",
  bulkActions: "bulkActions",
};
const HAND_MADE = /(?<![\w$.])feature\s*(?:<[^()]*>)?\(/g;

const FRAMEWORKS: readonly Framework[] = ["react", "angular", "vue"];

type Entries = Readonly<Record<string, string>>;

/** The binding's imports as the kit serves them. */
function kitImports(
  source: string,
  binding: string,
  kit: KitImport,
  entries: Entries
): StepResult["edits"][number]["edit"][] {
  const routes = Object.fromEntries(
    Object.entries(entries).map(([name, entry]) => [
      name,
      `${kit.adapter}/${entry}`,
    ])
  );
  const moves: ImportMoves = { redirects: {}, routes: { [binding]: routes } };
  return importEdits(source, moves)
    .filter(({ moved }) => moved > 0)
    .map(({ start, end, text }) => ({ start, end, text }));
}

/** The binding's imports in a file that does not say which kit draws them. */
function unplacedImports(
  { imports }: HostFile,
  binding: string,
  entries: Entries
): OpenUsage[] {
  return imports
    .filter(({ from }) => from === binding)
    .flatMap(({ names, end }) =>
      names.flatMap(({ imported }) => {
        const entry = entries[imported];
        if (entry === undefined) return [];
        return [
          {
            at: end - 1,
            message: `${imported}() from ${binding} draws no control in a kit's table. For a kit's table, import it from @adapttable/<kit>/${entry}.`,
          },
        ];
      })
    );
}

/** The hand-made features that stand for one the kit draws. */
function handMade(
  { file: { code }, imports }: HostFile,
  kit: KitImport,
  entries: Entries
): OpenUsage[] {
  const takesFeature = imports.some(
    ({ from, names }) =>
      from.startsWith(SCOPE) &&
      names.some(({ imported }) => imported === "feature")
  );
  if (!takesFeature) return [];
  return [...code.matchAll(HAND_MADE)].flatMap(({ index, 0: call }) => {
    const opens = index + call.length - 1;
    const patch = code.slice(opens, afterBracket(code, opens));
    return Object.entries(PATCHED).flatMap(([option, feature]) => {
      const entry = entries[feature];
      const isSet = new RegExp(String.raw`[{,]\s*${option}\b`).test(patch);
      if (entry === undefined || !isSet) return [];
      return [
        {
          at: index,
          message: `A feature() that sets ${option} draws no checkbox. Compose ${feature}() from ${kit.adapter}/${entry} in its place.`,
        },
      ];
    });
  });
}

export const kitFeatures: MigrationStep = (host) => {
  const [own] = host.markups;
  const kits = kitsOf(host.imports);
  const edits: StepResult["edits"][number][] = [];
  const open: OpenUsage[] = [];
  for (const framework of FRAMEWORKS) {
    const entries = KIT_FEATURES[framework];
    const binding = `${SCOPE}${framework}/features`;
    const [kit, ...others] = kits.filter(
      (each) => each.framework === framework
    );
    if (own && kit && others.length === 0) {
      for (const edit of kitImports(host.file.source, binding, kit, entries))
        edits.push({ markup: own, edit });
      open.push(...handMade(host, kit, entries));
    } else open.push(...unplacedImports(host, binding, entries));
  }
  return { edits, open };
};
