/**
 * Some features draw a kit's own control, so a kit's table takes them from the
 * kit: the binding's factory of the same name draws none.
 */
import type { Framework } from "../detect";
import { importEdits, type ImportMoves } from "../importMigration";
import type { MigrationStep, OpenUsage, StepResult } from "../steps";
import { memberEnd } from "../tableProps";
import {
  frameworkOf,
  type HostFile,
  type KitImport,
  kitsOf,
  SCOPE,
} from "../tables";

/** The kit entry that serves each such feature, by framework. */
const KIT_FEATURES: Readonly<
  Record<Framework, Readonly<Record<string, string>>>
> = {
  react: {
    bulkActions: "bulk-actions",
    rowActions: "row-actions",
    rowPinning: "row-pinning",
    selection: "selection",
  },
  angular: {
    bulkActions: "bulk-actions",
    rowPinning: "row-pinning",
    selection: "selection",
  },
  vue: {
    bulkActions: "bulk-actions",
    collapsibleColumnGroups: "column-groups",
    rowActions: "row-actions",
    rowPinning: "row-pinning",
    selection: "selection",
  },
};

/** The entries of one kit whose table draws more through its own features. */
const ADAPTER_FEATURES: Readonly<
  Record<string, Readonly<Record<string, string>>>
> = {
  "@adapttable/antd": { grouping: "grouping", groupingPanel: "grouping-panel" },
};

/** The kit's own feature an option of a hand-made one stands for. */
interface KitOwned {
  readonly feature: string;
  readonly entry: string;
  /** What is not drawn without it. */
  readonly control: string;
  /** The frameworks whose kits draw it from the feature. */
  readonly frameworks: readonly Framework[];
  /** Whether `feature(id, …)` still brings it, and only an object does not. */
  readonly byFeature?: boolean;
  /** Whether the option works beside the kit's own feature. */
  readonly beside?: boolean;
}

const SELECTION: KitOwned = {
  feature: "selection",
  entry: "selection",
  control: "row checkbox",
  frameworks: ["react", "angular", "vue"],
};

const OPEN_ROW: KitOwned = {
  feature: "rowDetail",
  entry: "row-detail",
  control: "open row",
  frameworks: ["angular"],
  byFeature: true,
};

const HAND_MADE_OPTIONS: Readonly<Record<string, KitOwned>> = {
  selectable: SELECTION,
  selectedIds: SELECTION,
  onSelectionChange: SELECTION,
  bulkActions: {
    ...SELECTION,
    feature: "bulkActions",
    entry: "bulk-actions",
  },
  filters: {
    feature: "filters",
    entry: "filters",
    control: "Filters button",
    frameworks: ["angular"],
    beside: true,
  },
  renderRowDetail: OPEN_ROW,
  nestedTable: { ...OPEN_ROW, feature: "nestedTable", entry: "nested-table" },
  rowActions: {
    feature: "rowActions",
    entry: "row-actions",
    control: "row button",
    frameworks: ["react", "angular", "vue"],
  },
};

/** A feature written by hand: `feature(id, …)`, or an object's `apply`. */
const HAND_MADE = /(?<![\w$.])(?:feature\s*(?=[<(])|apply\s*[:(])/g;

const FRAMEWORKS: readonly Framework[] = ["react", "angular", "vue"];

type Entries = Readonly<Record<string, string>>;

/** The features a file takes from a kit: any kit's, when it names none. */
function entriesOf(framework: Framework, kits: readonly KitImport[]): Entries {
  const adapters =
    kits.length > 0
      ? kits.map(({ adapter }) => adapter)
      : Object.keys(ADAPTER_FEATURES).filter(
          (adapter) => frameworkOf(adapter) === framework
        );
  return Object.fromEntries(
    [
      KIT_FEATURES[framework],
      ...adapters.map((adapter) => ADAPTER_FEATURES[adapter] ?? {}),
    ].flatMap((entries) => Object.entries(entries))
  );
}

/** The binding's imports as the kit serves them. */
function kitImports(
  source: string,
  binding: string,
  kit: KitImport,
  entries: Entries
): ReturnType<typeof importEdits> {
  const routes = Object.fromEntries(
    Object.entries(entries).map(([name, entry]) => [
      name,
      `${kit.adapter}/${entry}`,
    ])
  );
  const moves: ImportMoves = { redirects: {}, routes: { [binding]: routes } };
  return importEdits(source, moves).filter(({ moved }) => moved > 0);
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
            message: `${imported}() from ${binding} leaves out what a kit draws for it. For a kit's table, import it from @adapttable/<kit>/${entry}.`,
          },
        ];
      })
    );
}

/** The hand-made features that stand for one the kit draws. */
function handMade(
  { file: { code }, imports }: HostFile,
  { adapter, framework }: KitImport
): OpenUsage[] {
  const takes = (name: string): boolean =>
    imports.some(
      ({ from, names }) =>
        from.startsWith(SCOPE) &&
        names.some(({ imported }) => imported === name)
    );
  const takesFeature = takes("feature");
  const options = Object.entries(HAND_MADE_OPTIONS).filter(
    ([, { frameworks, feature, beside }]) =>
      frameworks.includes(framework) && !(beside && takes(feature))
  );
  return [...code.matchAll(HAND_MADE)].flatMap(({ index, 0: opening }) => {
    const isFeature = opening.startsWith("feature");
    if (isFeature && !takesFeature) return [];
    const made = code.slice(index, memberEnd(code, index + opening.length - 1));
    return options.flatMap(
      ([option, { feature, entry, control, byFeature }]) =>
        !(isFeature && byFeature) &&
        new RegExp(String.raw`[{,]\s*${option}\s*[:,}]`).test(made)
          ? [
              {
                at: index,
                message: `A feature written by hand that sets ${option} draws no ${control}. Compose ${feature}() from ${adapter}/${entry} in its place.`,
              },
            ]
          : []
    );
  });
}

export const kitFeatures: MigrationStep = (host) => {
  const [own] = host.markups;
  const kits = kitsOf(host.imports);
  const edits: StepResult["edits"][number][] = [];
  const open: OpenUsage[] = [];
  let movedImports = 0;
  for (const framework of FRAMEWORKS) {
    const binding = `${SCOPE}${framework}/features`;
    const drawnBy = kits.filter((each) => each.framework === framework);
    const [kit, ...others] = drawnBy;
    const entries = entriesOf(framework, drawnBy);
    if (own && kit && others.length === 0) {
      for (const { moved, ...edit } of kitImports(
        host.file.source,
        binding,
        kit,
        entries
      )) {
        edits.push({ markup: own, edit });
        movedImports += moved;
      }
      open.push(...handMade(host, kit));
    } else open.push(...unplacedImports(host, binding, entries));
  }
  return { edits, open, movedImports };
};
