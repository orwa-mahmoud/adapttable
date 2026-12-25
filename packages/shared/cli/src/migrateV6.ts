/**
 * The v6 codemod: one step per breaking change, each in a file of its own
 * under `v6/`. The features a table gains are written by one step, from a rule
 * for each.
 */
import { composeFeatures } from "./composeFeatures";
import {
  type FileResult,
  type IssueLines,
  type MigrationStep,
  runSteps,
} from "./steps";
import type { ReadBeside } from "./tables";
import { CARDS } from "./v6/cards";
import { COLUMN_LAYOUT } from "./v6/columnLayout";
import { FILTERS } from "./v6/filters";
import { kitFeatures } from "./v6/kitFeatures";
import { ROW_SELECTION } from "./v6/rowSelection";
import { SEARCH } from "./v6/search";
import { sortLevels } from "./v6/sortLevels";
import { statusStrip } from "./v6/statusStrip";
import { URL_STATE } from "./v6/urlState";
import { VUE_TABLE_PROPS } from "./v6/vueTableProps";

/** The assistant's sort capability as a whole string. */
const CAPABILITY = /(["'`])(view\.setSort)\1/;

const V6_STEPS: readonly MigrationStep[] = [
  sortLevels,
  kitFeatures,
  statusStrip,
  composeFeatures([
    URL_STATE,
    SEARCH,
    CARDS,
    FILTERS,
    COLUMN_LAYOUT,
    ROW_SELECTION,
    ...VUE_TABLE_PROPS,
  ]),
];

/**
 * Apply every v6 step to one file: a script, a Vue component, or an Angular
 * component with its template file.
 *
 * @param source - The file's text.
 * @param readBeside - Reads the template file an Angular component names.
 * @param lines - Which text an issue's line is counted in.
 * @returns The rewritten file and templates, and what needs a person.
 */
export function migrateV6File(
  source: string,
  readBeside: ReadBeside,
  lines?: IssueLines
): FileResult {
  const result = runSteps(source, readBeside, V6_STEPS, lines);
  if (result.changed || !CAPABILITY.test(source)) return result;
  // A policy or a backend names a capability with no import of AdaptTable.
  const code = source.replaceAll(new RegExp(CAPABILITY, "g"), "$1$2Levels$1");
  return { ...result, code, changed: true };
}
