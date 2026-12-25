# AdaptTable — agent and contributor guide

Working rules for this repository. They apply to AI agents and human
contributors alike; PRs are reviewed against them.

## Architecture: core is headless

`@adapttable/core` owns the engine — state, the filter model, operators, URL
serialization, chips, mutations, registries, and the state machines behind
every interaction. The framework bindings adapt them into hooks (`@adapttable/react`) or signals
(`@adapttable/angular`) or refs (`@adapttable/vue`) and render structure. Adapters own the look. Switching the kit in
the live demo must change how the whole table looks, including the Filters
popover and drawer: an MUI table filters with MUI controls, a Mantine table
with Mantine controls.

Unify the **model**, never the **pixels**. Framework-neutral logic — a
decision about state, layout, labels, URL state, keyboard maps, or sizes
that does not touch a framework's lifecycle or rendering — lives in core,
once. Bindings adapt that logic; they do not keep a second copy of it. The
standing pattern is **Chrome + slots**:

- The binding ships `*Chrome` components that own structure only — layout,
  the recursion over groups, keyboard wiring, localized labels, and the
  `data-adapttable-part` names — driven by the models and state machines in
  core.
- Every visible control (input, select, checkbox, button — anything the end
  user clicks) is a **required slot** the adapter fills with its own kit's
  component. Slots have no native fallback in core or the binding: a kit
  cannot silently render raw HTML. `adapter-unstyled` supplies native
  controls because native IS its kit; shadcn/tailwind build on unstyled.
- Do not add user-facing controls to core or the binding, and do not give a
  slot a default implementation. Invisible chrome (live regions, announcers,
  layout structure) is fine there.
- Feature parity means every kit has the feature **with its own components**.
  A shared look is not parity — copying one adapter's raw-HTML control into
  another adapter is the same defect as drawing it in core.
- If a kit's overlay or portal misbehaves inside the filter popover, fix it
  in that adapter (`disablePortal`, `getPopupContainer`, or that kit's native
  select) — never by weakening the slot contract.
- `data-adapttable-part` names and placement are part of the public contract:
  the same part lands on the same element in every adapter, and documented
  `classNames` keys are honored by every adapter that renders the part.
- A kit or AI binding talks only to its framework binding: a React kit
  imports only `@adapttable/react/…`, a Vue or Angular kit only its own
  binding, and `@adapttable/ai-react`, `ai-vue` and `ai-angular` likewise.
  Only a binding imports `@adapttable/core`, and it re-exports what the
  packages above it need. When one of them needs a core name its binding
  lacks, add the re-export to the binding — never import core from it. No
  package above a binding lists `@adapttable/core` in any dependency field
  or imports it from any file, tests included: their tests mount real tables
  through the binding. Core's deprecation notes point to core
  (`@adapttable/core/binding`), never to a framework package. ESLint and
  `check:boundary` enforce this.
- One store owns a table's state (`createTableStore` in core): the view state,
  the column layout, the row state and the derived view are slices of it.
  Changes go in as named actions, and a reader hears about a change only when
  the slice it reads moved. URL sync, saved views, undo/redo and the AI
  session subscribe to the store and dispatch to it; a table that does not use
  them never calls them. A binding reads slices through one adapter (a hook, a
  ref, a signal) and never writes to the store while rendering.
- A feature is declared once with `defineFeature`, typed end to end: the slice
  and actions it adds, the columns or rows it decorates, the regions it fills,
  its labels, URL keys and AI commands. `unknown` stays only at real
  boundaries (user row values, parsed URL input, model JSON), narrowed by a
  guard there; no `as unknown as` outside tests.
- The binding draws the table once per framework. A React kit fills
  `KitPrimitives` and the binding's `createDesktopTable` / `createMobileCards`
  draw from them; a Vue kit renders through `DesktopTableChrome`, an Angular
  kit through `AdaptDesktopStructure` / `AdaptMobileStructure`. A kit
  overrides a region only where its look needs different structure.
- Each entry point serves one audience. `@adapttable/core`'s main entry and
  each binding's main entry serve the names a table uses;
  `@adapttable/core/binding` (internal to AdaptTable packages) serves the
  bindings, and a binding's `./adapter` entry serves its kits. New machinery
  goes on those entries, never on a main entry; a name that leaves a main
  entry stays there as a deprecated alias of the same value or type until the
  next major. State a kit and the table share at runtime (an injection
  token, a feature registry, a store key) is declared once, and every entry
  imports it by package name from the entry that declares it, never by a
  relative path that would bundle a second copy. In Angular that entry is
  `@adapttable/angular`: ng-packagr builds each entry with every module it
  reaches by path, and `scripts/angular-injection-tokens.test.mjs` fails when
  a token is constructed in two bundles.

## Framework packages

- `packages/react/react` is the React binding; its eight supported kits live
  under `packages/react/adapter-*`.
- `packages/angular/angular` is the Angular binding, with signal controllers,
  templates, component renderers and structural Chrome.
- `@adapttable/angular-unstyled` (`packages/angular/adapter-angular-unstyled`)
  and `@adapttable/ng-zorro` (`packages/angular/adapter-ng-zorro`) provide
  native HTML and NG-ZORRO controls through that binding.
- `packages/angular/ai-angular` adds optional agent, assistant and speech
  bindings over neutral `@adapttable/ai`.
- The Angular binding, all nine Angular adapters and `@adapttable/ai-angular`
  are published on npm. Check the current manifest and registry version before
  choosing a changeset bump; package versions are independent.

- `packages/vue/vue` is the Vue binding. Its thirteen adapters live under
  `packages/vue/adapter-*` and supply native controls through the binding.

## Product decisions — settled, do not reopen

- Core is headless; adapters own appearance. Chrome + slots (above) is the
  settled widget architecture — do not reopen core-drawn controls or per-kit
  copies of the layout.
- Junior-friendly, senior-targeted: easy defaults for everyone, full control
  for experts — never trade one for the other.
- One word per concept: `server` is the remote-tier word, `useQuerySource`
  the query-library hook. No synonyms, no parallel callbacks, no
  config-object API.
- The showcase is the only demo app. Competitor comparisons stay factual and
  dated.
- A behaviour turns on only by composing its feature. The base names no
  feature. Table props are what every table has: the data or source, columns,
  the row key, labels, locale, layout and class names. Selection, filters,
  editing, grouping and the rest are `features` entries, with their options
  in the call. Omitting a feature renders nothing and costs nothing.
- The table never owns the data. Every write — edits, adds, deletes,
  reorders — is a callback to the host; the table asks, the host does.

## Process

- Branch off `main` for every change (`feat/…`, `fix/…`, `chore/…`); merge
  via PR. Never commit directly to `main`.
- One concern per commit. A commit that belongs to an issue names it with
  `Refs #N` in its body; the pull request body carries one `Closes #N` line per
  issue it completes, so the closing list is reviewed — and corrected if
  needed — before merge. A bare `(#N)` in a subject links but never closes. An
  issue closes when the PR that lists it merges: work that is only committed
  locally leaves its issue open, and closing one by hand is never the way it
  happens.
- Screenshots and scratch artifacts are temporary: keep them in
  `.playwright-mcp/` or `/tmp`, never the repo root, and delete them when
  done.

## The quality gate — green before every push, zero suppressions

`pnpm check` is the full local library gate. Husky runs `format:check` on
every commit (fast). Pre-push runs `pnpm check:if-needed` then
`pnpm e2e:if-needed`, using the same path classify as the PR Detect job:
docs, workflows, and README skip lint, types, coverage and build; a package
change still runs the full sequence:

```
format:check → lint → lint:root → check:readmes → check:docsurface
→ check:parts → typecheck → test:coverage → test:scripts → build
→ publint → smoke:dist → budget → test:e2e
```

- **Coverage floors are enforced per package** — do not lower a threshold to
  get green; raise real coverage or raise the design question.
- **Zero ignore comments.** No `eslint-disable`, `@ts-ignore`,
  `@ts-expect-error`, `prettier-ignore`, or coverage excludes to dodge a
  rule. Fix the root cause; if a rule seems genuinely wrong, raise it.
- Never weaken tests or assertions to pass. If a test fails, the code or the
  test is wrong — find out which.
- **`pnpm test:e2e` is part of the bar** — `pnpm check` does not run it.
  Pre-push runs `pnpm e2e:if-needed`: skip when the diff vs `origin/main` has
  no browser-relevant package, showcase, docs or E2E changes; run only changed
  E2E specs when that is all that changed; otherwise the full suite. Shared,
  React and Angular package edits and docs-only edits run Playwright. The PR
  workflow uses the same path set; README/metadata-only edits still skip it.
  Needs Chromium once: `pnpm exec playwright install chromium`.
- A change is not done until the gate is green with real command output —
  evidence, not assertions. Anything visual or keyboard-driven is also
  verified in a real browser.

### Feature definition of done

All adapters at parity · mobile card layout handled (or the behavior stated
explicitly) · RTL correct · keyboard accessible with screen-reader
announcements where the feature speaks · new labels localized in every
locale in `packages/shared/i18n` · state serializes to URL / Saved Views where the
feature is stateful · docs page + `llms.txt` registration + showcase
coverage where visual · tests with the coverage floors met.

## Changesets and version bumps

**The bump follows the change, per SemVer.** Pick it from what the change does,
not from habit:

1. Check real versions first — `packages/*/*/package.json` **and**
   `npm view <pkg> version`. Never guess from memory or chat.
2. Docs, demo media, changelog-only, bug fixes, UI corrections, internal
   refactors → `patch`. New user-facing feature or new public export →
   `minor`; that is what SemVer means and labelling one `patch` hides it from
   everyone reading the changelog. Breaking API → `major`, **only with the
   maintainer's approval** — never a default, never inferred from the work
   being finished.
3. A replaced path is deprecated in place and keeps working. Deprecations are
   not removed piecemeal: they stay until the maintainer decides to ship a
   major, and that release removes every deprecated path at once and carries
   the breaking changes parked for it. Until then, `@deprecated` plus a note
   naming the replacement is the whole of the change.
4. Versioning is independent per package — never tell users to match
   versions; exact pins resolve core automatically.

Release mechanics: merge the PR carrying its changeset → the bot opens a
"Version Packages" PR → a releaser approves and merges it to publish to npm. A main
push with neither a pending changeset nor an unpublished version skips the
Release job; publish is build → publint → `changeset publish`, not `verify:release`.
`pnpm version-packages` preserves the tested lockfile graph and updates only
linked workspace specifiers, then validates with a frozen install. Dependency
upgrades belong in a separately tested PR. CI and local gates recognize release
metadata by content, including starter pins and lockfile specifiers; any source,
manifest contract or resolved dependency change runs the normal checks.

## Generated vs hand-written files

Committed but **generated — never hand-edit**:

- `llms-full.txt` — built by `pnpm llms` from `docs/*.md` in the `DOCS`
  array order of `scripts/build-llms-full.mjs`. Edit docs → `pnpm format` →
  regenerate → commit, in that order.
- `apps/showcase/<adapter>/**/index.html` and the redirect stubs beside them —
  written by `node scripts/build-showcase-html.mjs` from
  `apps/showcase/matrix.mjs`. Edit the matrix → regenerate → commit;
  `scripts/showcase-html.test.mjs` fails the gate when they disagree.
- The files `packages/angular/adapter-ngx-bootstrap` shares with
  `adapter-ng-bootstrap` (each opens with a note saying so) — written by
  `node scripts/angular-bootstrap-shared.mjs`. Edit the ng-bootstrap file →
  regenerate → commit both; `scripts/angular-bootstrap-shared.test.mjs` fails
  the gate when they disagree.
- `packages/angular/adapter-{ng,ngx}-bootstrap/styles.css` — Bootstrap scoped
  to the kit, plus the rules of `scripts/angular-bootstrap-kit.css`. Edit that
  sheet → `pnpm styles` in both kits → commit all three.
- `packages/*/CHANGELOG.md` — written by changesets only.
- `pnpm-lock.yaml`.

Generated at build time and gitignored: `apps/docs/src/content/docs/` and
`apps/docs/public/llms*.txt` (from `sync-docs.mjs` — the canonical markdown
is root `docs/`; always edit there), plus `dist/`, `coverage/`, `.astro/`,
`.turbo/`.

Hand-written: root `docs/*.md`, `llms.txt` (the llmstxt.org index), README.

A new docs page needs **two registrations** or it silently misses the LLM
surface: the `DOCS` array in `scripts/build-llms-full.mjs` AND a link in
`llms.txt`.

## Showcase rules

- Each adapter demo renders only its own kit's components — mount the real
  `@adapttable/*` adapters, never cross-import kits, never mock the table.
- A demo page is registered **once**, in `apps/showcase/pages.mjs`: Vite's
  build inputs and the sitemap's `/demo/` URLs are both generated from that
  manifest, and `pnpm check:sitemap` verifies the composed site against it in
  the docs workflow. A page that must ship without being indexed — a redirect
  stub — sets `indexable: false`.
- The demo is **adapter-first**: each adapter has a landing page
  (`/demo/mantine/`) and one page per feature (`/demo/mantine/pivot/`), so a
  reader searching for a Mantine pivot table lands on one. Those pages are not
  written by hand — the adapters, the features and every word on the pages live
  in `apps/showcase/matrix.mjs`, which `pages.mjs` expands into the manifest,
  `scripts/build-showcase-html.mjs` writes the static HTML from, and
  `src/matrix/MatrixPage.tsx` renders. Add a feature there and it appears in the
  build, the sitemap, the nav and the served HTML at once.
- Column groups, RTL, realtime, rows, nested tables and accessibility are
  matrix features — one page per kit, same as filtering. Pagination is not a
  demo destination; the docs page owns that search. `/demo/rtl/` is a redirect
  stub to `/demo/mantine/rtl/`.
- Overlay contracts:
  - `filtersMode="popover"` (default) is a lightweight anchored card with
    **no backdrop**. It anchors under its trigger (flipping for RTL), closes
    on Escape and outside click, restores focus on Escape, sets
    `aria-expanded` on the trigger, and sits above sticky headers and pinned
    cells with zero bleed-through.
  - `filtersMode="drawer"` keeps a real backdrop that dims and blocks the
    background — each kit's native Drawer provides it.
  - Prefer each kit's native overlay primitive so portaling, z-index and
    focus handling come for free.
- Demo media in `apps/docs/public/media/` stays — including files nothing
  currently references; they are source material for re-cuts and re-uploads.
  The only defect is identical bytes under two names, which get consolidated.
