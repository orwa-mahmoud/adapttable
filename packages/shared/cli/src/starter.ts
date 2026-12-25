/**
 * The scaffold core: the sample every starter table shows, and the shape a
 * framework's template fills in. Each framework's template renders the same
 * people and the same columns into its own component syntax.
 */
import type { KitInfo } from "./detect";

/**
 * A file the scaffolder will write.
 *
 * @public
 */
export interface ScaffoldFile {
  /** Path relative to the project root. */
  path: string;
  /** File contents. */
  contents: string;
}

/** How one framework's starter is written, installed and wired into a host. */
export interface FrameworkTemplate {
  /**
   * The framework's name in the headline, beside the kit's; absent where the
   * kit's name alone is the headline.
   */
  readonly label?: string;
  /** Binding packages installed between core and the kit's adapter. */
  readonly bindings: readonly string[];
  /** Whether a kit extra the host already depends on is left as installed. */
  readonly keepsHostPeers: boolean;
  /** The starter component's source. */
  component(info: KitInfo): string;
  /** Where the starter component is written. */
  readonly componentPath: string;
  /** Files written beside the component: host setup a kit needs. */
  setupFiles(info: KitInfo): readonly ScaffoldFile[];
  /** The lines that tell the reader how to render the starter in a host. */
  hostSetup(info: KitInfo): readonly string[];
  /** The address of the docs page that covers the kit's setup. */
  guideUrl(info: KitInfo): string;
}

/** The documentation site every guide address starts with. */
export const DOCS_ORIGIN = "https://adapttable.orwamahmoud.com";

/** One sample person, as every starter declares it. */
interface Person {
  readonly id: string;
  readonly name: string;
  readonly email: string;
  readonly role: string;
}

const PEOPLE: readonly Person[] = [
  { id: "1", name: "Ada Lovelace", email: "ada@example.com", role: "Engineer" },
  { id: "2", name: "Alan Turing", email: "alan@example.com", role: "Founder" },
  {
    id: "3",
    name: "Grace Hopper",
    email: "grace@example.com",
    role: "Admiral",
  },
];

/**
 * One starter column: its field and whether it sorts. The table derives the
 * header and the cell value from the key.
 */
interface StarterColumn {
  readonly key: Exclude<keyof Person, "id">;
  readonly sortable: boolean;
}

const COLUMNS: readonly StarterColumn[] = [
  { key: "name", sortable: true },
  { key: "email", sortable: false },
  { key: "role", sortable: true },
];

const FIELDS: readonly (keyof Person)[] = ["id", "name", "email", "role"];

/** One feature of the starter table: its factory and the kit entry it is on. */
interface StarterFeature {
  readonly factory: string;
  readonly entry: string;
}

/** What every starter table composes, in the order its imports are sorted. */
const FEATURES: readonly StarterFeature[] = [
  { factory: "cards", entry: "cards" },
  { factory: "search", entry: "search" },
  { factory: "urlState", entry: "url-state" },
];

/** The import lines of the starter's features, from the kit's own entries. */
export function featureImports({ adapter }: KitInfo): string {
  return FEATURES.map(
    ({ factory, entry }) =>
      `import { ${factory} } from "${adapter}/${entry}";\n`
  ).join("");
}

/** The starter's features as calls: `cards(), search(), urlState()`. */
export function featureCalls(): string {
  return FEATURES.map(({ factory }) => `${factory}()`).join(", ");
}

/** The `Person` interface every starter declares. */
export function personInterface(): string {
  const fields = FIELDS.map((field) => `  ${field}: string;\n`).join("");
  return `interface Person {\n${fields}}\n`;
}

/** One sample person as an object literal's fields. */
function personFields(person: Person): string {
  return FIELDS.map((field) => `${field}: "${person[field]}"`).join(", ");
}

/** The sample rows, one object literal per line at `indent`. */
export function peopleRows(indent: string): string {
  return PEOPLE.map((person) => `${indent}{ ${personFields(person)} },\n`).join(
    ""
  );
}

/** The column definitions, one object literal per line at `indent`. */
export function columnRows(indent: string): string {
  return COLUMNS.map(
    ({ key, sortable }) =>
      `${indent}{ key: "${key}"${sortable ? ", sortable: true" : ""} },\n`
  ).join("");
}
