# Contributing to AdaptTable

Thanks for your interest! AdaptTable aims to be a friendly, well-documented,
high-coverage codebase — a great place for a first open-source contribution.

## Getting started

```bash
git clone https://github.com/orwa-mahmoud/adapttable.git
cd adapttable
nvm use          # Node 24, read from the committed .nvmrc
corepack enable  # provides the pinned pnpm
pnpm install
pnpm check   # lint + typecheck + test (coverage) + build
```

Published packages support Node.js 22.12.0 and newer, with packed-release
checks on Node 22.12 and Node 24. Contributors use the committed Node 24
toolchain so local work matches the primary CI jobs.

## Repo layout

```
packages/
  shared/            framework-neutral packages
    core/            @adapttable/core       engine — no framework imports
    ai/ server/ i18n/ cli/
  react/             the React binding and its kits
    react/           @adapttable/react      headless React binding + structural Chrome
    ai-react/        @adapttable/ai-react
    adapter-<kit>/   @adapttable/<kit>      one adapter per React UI kit
  angular/           the Angular binding, ai-angular and one adapter per kit
  vue/               the Vue binding, ai-vue and one adapter per kit
apps/                docs site and showcase
examples/            runnable examples, listed in examples/README.md
```

## Your first PR

**Every check runs in CI on your pull request** — format, lint, types, tests
with coverage, packaging, Playwright, peer-dependency floors, a packed-consumer
harness, a React version matrix, and CodeQL. The required wrap-ups are
**Lint**, **Unit**, **Package**, and **Playwright**.

Most of that is reproducible locally, so you can catch failures before you
push rather than in review:

```bash
pnpm check
```

That runs the contract checks (formatting, docs, parity) alongside lint, types
and tests with coverage for every package, then the build, then the script
tests and packaging checks. The `check` scripts in `package.json` are the exact
list.

**Green locally is not automatically green in CI.** CI also runs the e2e
suite, the peer floors, the consumer harness, the React matrix and CodeQL,
which are not part of the local command. Those are the ones most likely to
surprise you — if CI fails on something you could not run locally, that is
expected, and it is fine to ask for help on the PR.

A few things that trip people up the first time:

- **`pnpm format` fixes formatting failures.** `format:check` only reports
  them; it never rewrites your files.
- **Coverage thresholds are enforced per package** (the shared floor is 95%
  for lines, functions and statements and 90% for branches; a package can set
  its own). A new branch of logic needs a test in the same PR — the build fails
  otherwise, and that is intentional, not a reviewer preference.
- **We do not merge suppressions.** No `eslint-disable`, `@ts-ignore`,
  `@ts-expect-error`, or coverage exclusions to get a check green. If a rule
  looks wrong for your case, say so in the PR and we will sort it out together.
- **User-facing changes need a changeset** (`pnpm changeset`). See
  [Changesets](#changesets) below — a bug fix or docs correction
  is a `patch`, a new feature or public export is a `minor`, and a `major` needs
  the maintainer's approval first.

Small, focused PRs get reviewed fastest. If you are unsure whether an idea fits
before you build it, ask in
[Discussions](https://github.com/orwa-mahmoud/adapttable/discussions) — that is
where questions and ideas belong. Issues are for bug reports and concrete
feature proposals, each with its own template.

## Ground rules

- **`@adapttable/core` must stay headless** — no UI-kit, i18n-library, or
  router imports. All of that lives in adapters/presets.
- **TypeScript strict + full JSDoc** on every public symbol.
- **Tests are not optional.** We hold near-100% coverage. Add a primary
  `*.test.tsx` and, where branches remain, a `*.gaps.test.tsx`.
- **Zero code duplication** is the target (enforced via SonarQube).
- **Conventional commits** are appreciated; the title should read as an
  imperative ("Add X", "Fix Y").

## How features are built here

AdaptTable keeps one brain and many faces. These boundaries are what make a
feature PR mergeable:

- **Core owns behavior; adapters own appearance.** State machines, keyboard
  handling, queries and accessibility semantics live in `@adapttable/core`;
  each framework binding adapts them (hooks in React, signals in Angular, refs
  in Vue) and publishes render-model contracts for its kits, such as
  `@adapttable/react/adapter`. An adapter maps those
  contracts to its kit's components and adds no logic. If a feature seems to
  need logic inside an adapter, the core contract needs extending instead.
- **A behaviour turns on only by composing its feature.** The base names no
  feature. Omitting a feature renders no UI, attaches no handlers, and costs
  nothing for anyone not using it.
- **Heavy capabilities stay out of the base bundle.** Anything sizable ships
  as an optional package or subpath entry, so a simple CRUD table never pays
  for what it doesn't use.
- **The API is declarative.** Table state is a function of props; there is no
  imperative grid API to command. One-shot view actions (scroll to a row,
  focus a cell) are the only imperative helpers.
- **The table never mutates rows.** Editing and mutation features emit commits
  through callbacks; persistence belongs to the host application.
- **One word per concept.** Reuse the existing vocabulary (`server` for the
  remote tier, `useQuerySource` for query libraries) rather than introducing
  synonyms.
- **A feature ships everywhere or it isn't done:** every adapter, the
  mobile card layout, RTL, keyboard and screen-reader accessibility, and
  localizable labels.
- **A new docs page registers twice:** in the `DOCS` array of
  `scripts/build-llms-full.mjs` and as a link in `llms.txt` — the build only
  warns on a miss, it does not fail, so this is easy to overlook.

### Where a heavy feature lives

"Opt-in" is a claim about bytes, so it is settled by measurement.

A feature belongs in the main entry when importing it is the normal case and
its weight is small. Anything sizable — a parser, a formatter, a third-party
dependency, a whole export pipeline — gets its own subpath entry instead.
Adding one takes two edits: append the source file to `entry` in the package's
`tsdown.config.ts`, and add the matching key to `exports` in its
`package.json`, following the `./adapter` entry already there. Import it as
`@adapttable/core/<name>`. Shared internals stay in `src/` and are imported
normally by both entries; the bundler hoists what both use into a chunk, so
nothing is duplicated and nothing is dragged in by an entry that does not
reference it.

Keep every package `"sideEffects": false`. A single module with a side effect
defeats tree-shaking for everything that imports it, and the budget below is
usually how you find out.

`pnpm budget` (in `pnpm check` and in CI) packs the packages it needs, installs
the tarballs into a scratch consumer and bundles real consumer imports through
their published names. It fails on a fixture crossing its size ceiling, a name
reaching the base import that should have been shaken out, an import the
tarballs do not resolve, an entry that does not type-check against the packed
declarations, and a query or server entry that cannot run in Node without a
framework. It packs `dist/`, so run `pnpm build` first.

Both failures mean the same thing — a feature is being paid for by people who
did not ask for it. Move the weight behind a subpath entry. Raising a ceiling
in `scripts/bundle-ceilings.json` is a legitimate outcome when the growth is
genuinely in the base path, but it is a decision that belongs in the pull
request with a reason, never a quiet edit. A change that makes a table smaller
lowers its ceiling: `node scripts/bundle-budget.mjs --update` writes the sizes it
measured, each with 3% of headroom.

## Definition of done (per package)

`builds + typechecks + lints + tests pass` with coverage thresholds met.

## Changesets

Every user-facing change needs a changeset:

```bash
pnpm changeset
```

Pick the affected packages and a semver bump; write a one-line summary that
will land in the changelog.

## Code of conduct

By participating you agree to uphold our [Code of Conduct](./CODE_OF_CONDUCT.md).
