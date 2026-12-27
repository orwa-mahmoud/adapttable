/**
 * What the steps of a release's codemod share: each reads the same text and
 * says what it changes there, so the steps run in any order and every issue
 * has its place in the file as it was and as it becomes.
 */
import { applyEdits, type TextEdit } from "./edits";
import { issueAt, type MigrationResult } from "./importMigration";
import { type Markup } from "./tableProps";
import { type HostFile, type ReadBeside, readHostFile } from "./tables";

/** A usage a person has to settle, at an offset of the file. */
export interface OpenUsage {
  readonly at: number;
  readonly message: string;
}

/** What a step changes and leaves. */
export interface StepResult {
  /** The edits, each in the text it was read from. */
  readonly edits: readonly {
    readonly markup: Markup;
    readonly edit: TextEdit;
  }[];
  readonly open: readonly OpenUsage[];
  /** How many names it takes from another entry; none when absent. */
  readonly movedImports?: number;
}

/** One breaking change's rewrite of a file. */
export type MigrationStep = (host: HostFile) => StepResult;

/** A file a migration writes beside the one it was given. */
export interface BesideFile {
  /** Its path as the component writes it. */
  readonly path: string;
  readonly code: string;
}

/** What a migration of a file and its templates leaves. */
export interface FileResult extends MigrationResult {
  readonly beside: readonly BesideFile[];
}

/** Which text an issue's line is counted in. */
export type IssueLines = "read" | "written";

/**
 * Run the steps over one file.
 *
 * @param source - The file's text.
 * @param readBeside - Reads the template file an Angular component names.
 * @param steps - The steps, in the order their issues are listed.
 * @param lines - Whether an issue names its line in the file as it was read
 *   or as it is written back.
 * @returns The rewritten file, its rewritten templates and what is left.
 */
export function runSteps(
  source: string,
  readBeside: ReadBeside,
  steps: readonly MigrationStep[],
  lines: IssueLines = "read"
): FileResult {
  const host = readHostFile(source, readBeside);
  if (!host)
    return {
      code: source,
      changed: false,
      movedImports: 0,
      issues: [],
      beside: [],
    };
  const results = steps.map((step) => step(host));
  const editsOf = (url: string | undefined): TextEdit[] =>
    results
      .flatMap(({ edits }) => edits)
      .filter(({ markup }) => markup.template?.url === url)
      .map(({ edit }) => edit);
  const { code, at } = applyEdits(source, editsOf(undefined));
  const issues = results
    .flatMap(({ open }) => open)
    .sort((left, right) => left.at - right.at)
    .map((usage) =>
      lines === "written"
        ? issueAt(code, at(usage.at), usage.message)
        : issueAt(source, usage.at, usage.message)
    );
  const templates = new Map(
    host.markups.flatMap(({ template, source: text }) =>
      template ? [[template.url, text] as const] : []
    )
  );
  const beside = [...templates].flatMap(([path, text]) => {
    const edited = applyEdits(text, editsOf(path)).code;
    return edited === text ? [] : [{ path, code: edited }];
  });
  const changed = code !== source || beside.length > 0;
  const movedImports = results.reduce(
    (total, step) => total + (step.movedImports ?? 0),
    0
  );
  return { code, changed, movedImports, issues, beside };
}
