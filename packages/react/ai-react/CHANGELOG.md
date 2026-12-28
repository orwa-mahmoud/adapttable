# @adapttable/ai-react

## 0.4.2

### Patch Changes

- 47c8391: The assistant:
  
  - A panel beside the table shows the write that waits for the reader with the
    session alone, as in the README. Undo, progress and "always allow" work there
    too.
  - A streamed reply carries `sessionId`, `pin` and `continueWithResults`, so a
    turn that asks for its results gets them.
  - The agent offers a cell edit only where the table can make it: with
    `editing()` alone, set `commit: "immediate"`, or compose `batchEditing()`.
  - Answering an approval, stopping or undoing a turn, or taking a permission back
    keeps the keyboard in the panel.
  - Setting the filters replaces the ones in force, so the agent can drop one and
    an undo takes back the one it added.
- Updated dependencies [47c8391]
- Updated dependencies [47c8391]
- Updated dependencies [47c8391]
- Updated dependencies [6f0d066]
- Updated dependencies [1bd11f7]
- Updated dependencies [47c8391]
- Updated dependencies [47c8391]
- Updated dependencies [cb92e70]
- Updated dependencies [c31741d]
- Updated dependencies [a9b4a8e]
- Updated dependencies [e68576f]
- Updated dependencies [e61cee7]
- Updated dependencies [04af413]
  - @adapttable/ai@0.11.2
  - @adapttable/react@4.1.0

## 0.4.1

### Patch Changes

- 944f93e: The package pages list every feature with its import and its guide, beside clips of the table at work.
- Updated dependencies [944f93e]
  - @adapttable/ai@0.11.1
  - @adapttable/react@4.0.1

## 0.4.0

### Minor Changes

- 80ea6e0: For the tables of this release: `@adapttable/react` 4, `@adapttable/vue` 0.13 and `@adapttable/angular` 0.17. Update them together with your kit. An assistant sorts with `view.setSortLevels`, by one column or several.

### Patch Changes

- cd0edbb: A table that holds its own state tells your handler about it.
  
  - In React, `selection({ onSelectionChange })` without `selectedIds` is called with the rows selected at the start and after every change, once each. In React and Angular, `onCollapsedGroupIdsChange` and `onExpandedIdsChange` are called after every change when you leave out the matching ids. The React hooks `useSelection`, `useGroupCollapse` and `useTreeExpansion` tell their handler of every change too.
  - `useTableChrome` and `useDataTable` with `bulkActions` start from `defaultSelectedIds`.
  - The table agent's `bridge.publish` is called when a column is hidden, moved or pinned and when the selection changes, in React as in Vue and Angular. A feature follows the table's commits with `useTableRuntime().subscribe`.
  - React: `densityChooser()` keeps the density a reader picks in the address, so a reload, a shared link and a saved view bring it back. The table prop `defaultDensity` names the one it starts at.
  - React: `rowDetail` and `nestedTable` take `expandedRowIds` and `onExpandedRowIdsChange`, `tree` takes `defaultExpandedIds`, and `grouping` takes `defaultCollapsedGroupIds`.
  - React: `useSavedViews` returns `error`, why the last change to the views was not kept.
  - An assistant drawn inside the table, on the session from `useFeatureState(TABLE_AGENT_STATE)`, finishes its answer when the table draws again.
- 3170879: A table with `standardFeatures()` loads 9 to 13 KiB gzip less (MUI 126.2 → 116.8 KiB), and the headless hooks 2.3 KiB less (21.4 → 19.1 KiB). Rows and cards draw again only when their own data, selection or position changes, and the packages no longer depend on `react-compiler-runtime`.
  
  A table with `editing()` alone loads 6.8 KiB gzip less (MUI 81.9 → 75.0 KiB): undo history, row editing and batch editing come with their own features.
- Updated dependencies [d534915]
- Updated dependencies [5cdc4b0]
- Updated dependencies [d534915]
- Updated dependencies [d534915]
- Updated dependencies [5cdc4b0]
- Updated dependencies [d534915]
- Updated dependencies [d534915]
- Updated dependencies [d534915]
- Updated dependencies [54e9ab7]
- Updated dependencies [96476e1]
- Updated dependencies [23b155b]
- Updated dependencies [57c879c]
- Updated dependencies [069559c]
- Updated dependencies [d534915]
- Updated dependencies [5cdc4b0]
- Updated dependencies [5c6d883]
- Updated dependencies [5e18fb7]
- Updated dependencies [5cdc4b0]
- Updated dependencies [f92b8a2]
- Updated dependencies [b8b08b8]
- Updated dependencies [d534915]
- Updated dependencies [cd0edbb]
- Updated dependencies [d534915]
- Updated dependencies [f481c78]
- Updated dependencies [3170879]
- Updated dependencies [5cdc4b0]
- Updated dependencies [93e3c64]
- Updated dependencies [5cdc4b0]
- Updated dependencies [d534915]
- Updated dependencies [96476e1]
- Updated dependencies [d534915]
  - @adapttable/ai@0.11.0
  - @adapttable/react@4.0.0

## 0.3.0

### Minor Changes

- c3ebaac: One API across React, Vue and Angular. Feature factories take an options object: `cellSpan(getCellSpan, { appearance })`, `print(onPrint, { button })`, `rowDetail(render, { defaultExpandedRowIds })` and `nestedTable(nested, { defaultExpandedRowIds })`. Spanning column headers draw when the table composes `columnGroups()` or `collapsibleColumnGroups()`, which every kit exports from its `/column-groups` entry; without either, the leaves share one header row. `EditingOptions` types the options of `editing`, `rowEditing` and `batchEditing` in every binding.
  
  Names follow one rule: a hook `useX` takes `UseXOptions`, an Angular `injectX` takes `XInjectOptions`. React's `flattenReactColumnTree` is `flattenColumns`; Angular's `injectRowSelection` is `injectSelection`, `injectTableEditHistory` is `injectEditHistory`, `filterOptionsFor` is `injectFilterOptions`, and every `inject*` takes `{ injector }`. Kit machinery (pin styles, row-pin and row-action keys, shortcuts, filter-chrome helpers) lives on each binding's `/adapter` entry. Every binding's main entry serves the same core names, and Vue gains `useTableData`, `useTableVirtualization`, `useHighlight`, `useEditConflict`, `useBulkActionRunner` and the media composables. `npx @adapttable/cli migrate-v5 src` rewrites the renamed and moved imports.

### Patch Changes

- Updated dependencies [db6abf3]
- Updated dependencies [c3ebaac]
- Updated dependencies [c3ebaac]
- Updated dependencies [c3ebaac]
- Updated dependencies [c3ebaac]
  - @adapttable/react@3.0.0
  - @adapttable/ai@0.10.0

## 0.2.31

### Patch Changes

- @adapttable/react@2.2.2
  - @adapttable/ai@0.9.4

## 0.2.30

### Patch Changes

- Updated dependencies [d3bb936]
- Updated dependencies [76b61b7]
- Updated dependencies [698b60d]
  - @adapttable/react@2.2.1
  - @adapttable/ai@0.9.3

## 0.2.29

### Patch Changes

- Updated dependencies [edcffb6]
- Updated dependencies [bfe0c9a]
- Updated dependencies [1fd13dd]
- Updated dependencies [1e669e0]
- Updated dependencies [064d59b]
  - @adapttable/react@2.2.0
  - @adapttable/ai@0.9.2

## 0.2.28

### Patch Changes

- Updated dependencies [b1ecec9]
- Updated dependencies [f5a6b28]
- Updated dependencies [4ceb45f]
  - @adapttable/react@2.1.1
  - @adapttable/ai@0.9.1

## 0.2.27

### Patch Changes

- Updated dependencies [c30bc2e]
- Updated dependencies [c30bc2e]
- Updated dependencies [564ebe8]
  - @adapttable/ai@0.9.0
  - @adapttable/react@2.1.0

## 0.2.26

### Patch Changes

- Updated dependencies [cbef136]
  - @adapttable/react@2.0.2

## 0.2.25

### Patch Changes

- Updated dependencies [ea5761c]
- Updated dependencies [93bf6f1]
  - @adapttable/react@2.0.1
  - @adapttable/ai@0.8.1

## 0.2.24

### Patch Changes

- 923b252: A table agent loads the WebMCP registrar only when it sets `webmcp`. The controller is also on the new `@adapttable/ai/agent` entry, which the React, Vue and Angular bindings now use, so `tableAgent` starts 0.54–0.58 KiB smaller in each framework and the registrar arrives as a 1.1 KiB chunk the first time a table offers itself to a page agent.
- Updated dependencies [923b252]
- Updated dependencies [d1f33b7]
- Updated dependencies [501fb5c]
- Updated dependencies [35abf7a]
- Updated dependencies [340c486]
- Updated dependencies [f94d978]
- Updated dependencies [e0ed9dd]
- Updated dependencies [5545290]
- Updated dependencies [1bf65dd]
- Updated dependencies [ee0f202]
- Updated dependencies [536aa89]
- Updated dependencies [04d741f]
- Updated dependencies [cdbba81]
- Updated dependencies [cb9f9db]
- Updated dependencies [da4baa0]
- Updated dependencies [bee0c9f]
- Updated dependencies [636d0ad]
- Updated dependencies [8af4736]
- Updated dependencies [bb9ee7a]
- Updated dependencies [633e23c]
- Updated dependencies [ed8a86d]
- Updated dependencies [d2beb5a]
- Updated dependencies [a96cfee]
- Updated dependencies [fbc52e8]
- Updated dependencies [7ad8d9a]
- Updated dependencies [03d7f36]
- Updated dependencies [08245ea]
- Updated dependencies [5d503be]
- Updated dependencies [bb4e606]
- Updated dependencies [ffd1a07]
- Updated dependencies [ad4c90a]
- Updated dependencies [3ecb133]
- Updated dependencies [5a791f2]
- Updated dependencies [3c0ae19]
- Updated dependencies [6612d37]
- Updated dependencies [c60895f]
- Updated dependencies [48cea86]
- Updated dependencies [d1b7ece]
- Updated dependencies [1bfa985]
- Updated dependencies [4effc96]
- Updated dependencies [eb084d0]
- Updated dependencies [5b7bc3c]
- Updated dependencies [b36d160]
- Updated dependencies [3b2a5bd]
  - @adapttable/ai@0.8.0
  - @adapttable/react@2.0.0

## 0.2.23

### Patch Changes

- Updated dependencies [6bee472]
  - @adapttable/react@1.12.0
  - @adapttable/ai@0.7.2

## 0.2.22

### Patch Changes

- 360e323: `@adapttable/ai-react` no longer depends on `@adapttable/core`; it reaches the table only through `@adapttable/react` and `@adapttable/ai`.
- fb0e3af: Doc comments name a link target only when the entry point that publishes the comment exports it; any other name is written as code. Editor hovers and the API reference show no broken links.
- Updated dependencies [75dbf94]
- Updated dependencies [fb0e3af]
- Updated dependencies [2582d80]
- Updated dependencies [42282d3]
  - @adapttable/react@1.11.0
  - @adapttable/ai@0.7.1

## 0.2.21

### Patch Changes

- 0fca0b0: The AI packages run one definition per command.
  
  - Each built-in agent capability is one command object — schema, argument reading, live guide, preview and apply — and the session runs every capability, built-in or custom, through the same registry. `@adapttable/ai/openai` no longer loads the capability guides (about 2.7 KB gzip off that entry).
  - `describe` publishes output schemas matching what each capability returns (`rows.read`'s row envelope, `view.describe`'s columns, filters and pagination, and write results with `partial` approval, `approvalReason` and per-row `results`).
  - Dictation and the assistant run on shared helpers (`createSpeechSession` on `@adapttable/ai/voice`; `tableAssistantInputs`, `tableAssistantFields`, `assistantUndoView` on `@adapttable/ai/assistant`), so React, Vue and Angular behave the same: choosing a dictation language with voice off writes nothing, and a panel inside the table reports a write waiting on the reader as awaiting approval.
  - Approvals answer the keyboard in every binding: Vue's strip above the table moves focus to Reject when a change arrives and Escape rejects it; in Angular, Escape belongs to an open approval dialog and leaves the assistant panel open.
  - The transports and the agent contract are organized into modules by responsibility, with every export unchanged.
- Updated dependencies [0fca0b0]
- Updated dependencies [0fca0b0]
- Updated dependencies [d92b039]
- Updated dependencies [693ad8e]
- Updated dependencies [cbda297]
- Updated dependencies [39057e0]
- Updated dependencies [0fca0b0]
- Updated dependencies [9897b46]
- Updated dependencies [0fca0b0]
- Updated dependencies [8bc96c5]
- Updated dependencies [f20f914]
- Updated dependencies [39057e0]
- Updated dependencies [aa07a99]
- Updated dependencies [39057e0]
- Updated dependencies [0fca0b0]
- Updated dependencies [b8b52f4]
- Updated dependencies [0fca0b0]
- Updated dependencies [0fca0b0]
- Updated dependencies [0fca0b0]
- Updated dependencies [0fca0b0]
  - @adapttable/core@3.14.0
  - @adapttable/react@1.10.0
  - @adapttable/ai@0.7.0

## 0.2.20

### Patch Changes

- Updated dependencies [7dee39f]
  - @adapttable/core@3.13.1
  - @adapttable/react@1.9.1
  - @adapttable/ai@0.6.6

## 0.2.19

### Patch Changes

- Updated dependencies [7cd8e5c]
- Updated dependencies [91ea216]
- Updated dependencies [aa06136]
- Updated dependencies [549ee08]
- Updated dependencies [702a702]
- Updated dependencies [7ee7489]
- Updated dependencies [b4f2c66]
- Updated dependencies [4b3a395]
- Updated dependencies [e50c6c8]
- Updated dependencies [2e930c2]
- Updated dependencies [858ef5b]
  - @adapttable/react@1.9.0
  - @adapttable/core@3.13.0
  - @adapttable/ai@0.6.5

## 0.2.18

### Patch Changes

- Updated dependencies [e3e40e7]
- Updated dependencies [ffc8540]
  - @adapttable/core@3.12.0
  - @adapttable/react@1.8.0
  - @adapttable/ai@0.6.4

## 0.2.17

### Patch Changes

- b33a9ee: Keep table state and editing history consistent across async work and framework lifecycles.
  
  - Restore AI query state before pagination during undo, include pagination side effects in single-action undo, and retire undo/resume state when chat is cleared.
  - Ignore obsolete lazy tree requests after disconnect and allow pending rows to reload on reconnect.
  - Serialize saved-view storage writes, wait for pending writes before reload, retain replacement metadata, and remove renamed views only after their replacement saves successfully.
  - Keep disabled or disconnected editing history inert. Capture undo values before host writes, but record inline and batch saves only after success, preserving redo when saves fail.
  - Keep React assistants alive through Strict Mode replay, preserve WebSocket connections across equivalent protocol arrays, and scroll virtual rows into view during keyboard navigation. Batch virtual row measurements safely during React commits.
  - Synchronize mounted range filters after persisted state changes in React, Angular and Vue, while retaining local previews across unrelated changes.
  - Report absolute virtualized column positions and total column counts to assistive technology in Angular.
  - Stabilize Angular virtual keyboard navigation by measuring rows after rendering, revealing unmounted destinations, and suppressing the page-level sentinel below bounded virtual tables.
  - Await asynchronous paste/fill saves, preserve history until they succeed, and announce rejected saves or invalid pasted values without unhandled promise failures. Add localized fill failure messages in every locale.
  - Compute selection statistics without argument-count overflow or intermediate value matrices, count only loaded cells, and bound copy/statistics work to the loaded selection. Keep clipboard and export value resolution aligned while reducing optional feature bundle size.
  - Retire obsolete validation and save results across clear/retry transitions, release completed request identities, clear stale errors after synchronous retries, and preserve the original save error if a host formatter throws.
  - Honor zero/sub-unit edit-history depth and snapshot redo descriptors before a host reuses its batch array.
  - Detect a fill series once per source lane instead of recomputing it for every destination cell, keeping large drag-fill gestures responsive.
  - Handle copy/cut/paste/fill/find shortcuts with Caps Lock and report rejected fill parsing without throwing or extending the selected range.
  - Compute pivot min/max without spreading large groups into function arguments, avoiding stack-limit failures on large datasets.
  - Replace obsolete field errors from row validation when the row is checked again, preserving independent cell-validator errors and clearing both sources on reset.
  - Share one Reka runtime across showcase kits so Nuxt UI shortcut menus can receive focus inside the mobile assistant sheet and Escape closes the menu alone.
  - Keep assistant receipts readable without compounded opacity, improve neutral status and secondary control contrast, and use Naive UI's text token for the composer placeholder. Verify all supported assistants in light and dark themes with browser contrast checks.
  - Ignore server export progress callbacks after the run succeeds, fails or is dismissed, keeping terminal outcomes stable.
  - Retire React's all-matching selection on query reset even without explicit selected IDs, and when across-page selection becomes unavailable.
  - Retire pending clipboard reads and cuts when the grid detaches, preventing delayed host writes after unmount or remount.
  - Reset Vue row selection when search, filters or grouping change, retain it across paging and sorting, and respect controlled host refusal. Include compound filters in React's selection reset key.
  - Improve warning status and approval button contrast with native kit colors, including light and dark approval/rejection states.
  - Announce copy value-conversion failures without throwing, writing an incomplete clipboard or clearing cut cells.
- Updated dependencies [b33a9ee]
- Updated dependencies [426d44f]
  - @adapttable/core@3.11.0
  - @adapttable/ai@0.6.3
  - @adapttable/react@1.7.4

## 0.2.16

### Patch Changes

- 43e2007: Keep dictation usable after React Strict Mode effect cleanup, and release the previous recognizer when voice is disabled or its mode or languages change. Preserve current draft callbacks and active dictation across equivalent language lists.
- Updated dependencies [753873b]
- Updated dependencies [c201ffb]
- Updated dependencies [330566b]
- Updated dependencies [d35c348]
- Updated dependencies [d7ddec5]
  - @adapttable/react@1.7.3
  - @adapttable/core@3.10.0
  - @adapttable/ai@0.6.2

## 0.2.15

### Patch Changes

- Updated dependencies [c8d10ab]
  - @adapttable/react@1.7.2

## 0.2.14

### Patch Changes

- Updated dependencies [29ff08e]
- Updated dependencies [9213f9a]
  - @adapttable/react@1.7.1
  - @adapttable/core@3.9.1
  - @adapttable/ai@0.6.1

## 0.2.13

### Patch Changes

- Updated dependencies [0120bd4]
- Updated dependencies [f3240c8]
- Updated dependencies [19da962]
- Updated dependencies [d32983f]
- Updated dependencies [da5d11b]
- Updated dependencies [1946b61]
- Updated dependencies [f187f9e]
- Updated dependencies [11cea28]
- Updated dependencies [05b436c]
- Updated dependencies [88840eb]
- Updated dependencies [d32983f]
- Updated dependencies [aebbd39]
  - @adapttable/ai@0.6.0
  - @adapttable/core@3.9.0
  - @adapttable/react@1.7.0

## 0.2.12

### Patch Changes

- Updated dependencies [143d5bf]
- Updated dependencies [8d1e749]
- Updated dependencies [143d5bf]
  - @adapttable/core@3.8.1
  - @adapttable/ai@0.5.2
  - @adapttable/react@1.6.0

## 0.2.11

### Patch Changes

- Updated dependencies [42a4349]
- Updated dependencies [42a4349]
- Updated dependencies [42a4349]
  - @adapttable/ai@0.5.1
  - @adapttable/core@3.8.0
  - @adapttable/react@1.5.0

## 0.2.10

### Patch Changes

- d6e065c: Core owns the rest of what a second binding would otherwise copy from React. `@adapttable/core/binding` gains the state shapes the binding hooks return (`SelectionState`, `GridFocusState`, `TreeExpansionState`, `RowPinningState`, the URL-state results, `UseTableDataResult` and others), the `DENSITY_STATE` and `ROW_REORDER` keys with their state types, and the column-default and same-rows helpers (`resolveColumnDefaults`, `resolveColumnHeaders`, `columnPathText`, `sameRows`). `@adapttable/core` gains the column menu's drag-and-drop rules and state (`createColumnDragController`, `startColumnDrag`, `acceptColumnDrag`, `dropColumn`, `columnReorderKeyDown`), and `@adapttable/core/formula` the formula URL-state result. `@adapttable/ai` owns `TABLE_AGENT_STATE`.
  
  `@adapttable/react`, `@adapttable/ai-react` and `@adapttable/angular` re-export or call these under their existing names; their public APIs and behaviour are unchanged.
- Updated dependencies [d6e065c]
- Updated dependencies [643545d]
- Updated dependencies [ed815b3]
- Updated dependencies [96e5cc0]
  - @adapttable/core@3.7.0
  - @adapttable/ai@0.5.0
  - @adapttable/react@1.4.0

## 0.2.9

### Patch Changes

- 4613ab6: `tableAgent` runs on `createTableAgentController` from `@adapttable/ai`. Its API is unchanged.
- Updated dependencies [4613ab6]
- Updated dependencies [73d62b5]
- Updated dependencies [8c6aeda]
- Updated dependencies [6bec4e8]
- Updated dependencies [1bce1a4]
  - @adapttable/core@3.6.0
  - @adapttable/ai@0.4.0
  - @adapttable/react@1.3.6

## 0.2.8

### Patch Changes

- Updated dependencies [e5615bd]
  - @adapttable/core@3.5.0
  - @adapttable/react@1.3.5
  - @adapttable/ai@0.3.2

## 0.2.7

### Patch Changes

- Updated dependencies [7ee30f8]
- Updated dependencies [343239c]
  - @adapttable/core@3.4.0
  - @adapttable/react@1.3.4
  - @adapttable/ai@0.3.1

## 0.2.6

### Patch Changes

- 36d14b9: `@adapttable/ai` exports the mapping from a table's runtime view to an agent session — `bindLiveSession` with the observation, row reads, apply and approval helpers beside it — so a binding for any framework can put an agent on a live table. `@adapttable/ai-react` builds its session from it; its API and behaviour are unchanged.
- Updated dependencies [36d14b9]
- Updated dependencies [36d14b9]
- Updated dependencies [36d14b9]
- Updated dependencies [36d14b9]
- Updated dependencies [36d14b9]
- Updated dependencies [36d14b9]
  - @adapttable/ai@0.3.0
  - @adapttable/core@3.3.0
  - @adapttable/react@1.3.3

## 0.2.5

### Patch Changes

- 3bb83b4: The table agent reads server-data tables whose rows hold a `BigInt` or a circular reference; it no longer throws while building the manifest.

## 0.2.4

### Patch Changes

- cbe937e: The docs and live demo now live at [adapttable.orwamahmoud.com](https://adapttable.orwamahmoud.com/), with React docs under `/react/`. Package homepages and README links point there; the previous addresses redirect.
- Updated dependencies [cbe937e]
  - @adapttable/ai@0.2.3
  - @adapttable/core@3.2.2
  - @adapttable/react@1.3.2

## 0.2.3

### Patch Changes

- Updated dependencies [32677fd]
- Updated dependencies [068ba7e]
- Updated dependencies [6911b24]
- Updated dependencies [46a9ec3]
- Updated dependencies [7565dc4]
- Updated dependencies [79c9956]
- Updated dependencies [308effa]
- Updated dependencies [57d1217]
  - @adapttable/core@3.2.1
  - @adapttable/react@1.3.1
  - @adapttable/ai@0.2.2

## 0.2.2

### Patch Changes

- Updated dependencies [338e626]
  - @adapttable/react@1.3.0

## 0.2.1

### Patch Changes

- Updated dependencies [3cf4297]
- Updated dependencies [5e66063]
- Updated dependencies [06c3694]
- Updated dependencies [14ba2ea]
- Updated dependencies [037c2a5]
- Updated dependencies [1039051]
  - @adapttable/core@3.2.0
  - @adapttable/react@1.2.0
  - @adapttable/ai@0.2.1

## 0.2.0

### Minor Changes

- 96110a1: `tableAgent` offers every row and bulk action the host composed as a governed agent capability — `rowAction.<key>` on one row, `bulkAction.<key>` on the current selection. The table's write policy and approval apply, an action's `ai.approval` overrides them, an action with a `confirm` block asks a person, and `ai: false` keeps an action away from the agent. `tableActionCapabilities` builds the same definitions for `createAgentSession`.
- 832d63d: A backend-mode voice clip can be the assistant's turn: `useSpeechInput({ onClip: assistant.sendClip })` sends it through the HTTP transport on the turn's first round, and the backend's `transcript` becomes the reader's message, with a localized "Voice message" placeholder until it arrives. `createAgentHttpClient().send` takes `audio` and `onTranscript`, and `AssistantTransport.send` receives `audio`.

### Patch Changes

- Updated dependencies [96110a1]
- Updated dependencies [42f4117]
- Updated dependencies [9c0d3ef]
- Updated dependencies [c587812]
- Updated dependencies [bd95c61]
- Updated dependencies [d90cdd1]
- Updated dependencies [e82b90f]
- Updated dependencies [832d63d]
- Updated dependencies [81eeb48]
- Updated dependencies [e245987]
- Updated dependencies [65306b8]
- Updated dependencies [84fbb7d]
- Updated dependencies [d91b4f1]
- Updated dependencies [d6e7d65]
- Updated dependencies [ad6532c]
- Updated dependencies [0a5aa1b]
- Updated dependencies [ea48c20]
- Updated dependencies [67d276d]
- Updated dependencies [091be10]
- Updated dependencies [aa57a3a]
  - @adapttable/ai@0.2.0
  - @adapttable/core@3.1.0
  - @adapttable/react@1.1.0

## 0.1.0

### Minor Changes

- 9b310ab: Introduce `@adapttable/ai-react`, the React integration for the
  framework-neutral `@adapttable/ai` package.
  
  `tableAgent` connects a table's live capabilities, columns, source and host
  callbacks to an agent session. `useTableAssistant` connects the headless
  conversation controller to React. Cell, row and batch editing are exposed
  through their wired editing channels.
  
  React DOM 18 or 19 is a peer dependency. Binding-owned view changes are
  committed before returning their execution revision, so sequential commands
  can follow their own updates without accepting unrelated reader changes.
  
  The bridge can publish the session, view inputs, approvals and remembered
  allowances to a panel mounted outside the table. Pass the published
  `contextInputs` and `alwaysAllow` state to `useTableAssistant` when the
  panel cannot read the table's feature state directly.
  
  `tableAgent` samples the columns whose author set `ai.sample`, once per
  contract, and hands the values into the context — a model then filters on the
  spelling the table stores rather than guessing one.
  
  `useTableAssistant` takes `messages` and `onMessagesChange` for a host that
  owns the transcript, and `conversation` for how much of it is sent with each
  turn.
  
  `useTableAssistant` returns `resume`, `interrupted` and `resumable` for a
  connection that went while the work carried on, and `progress` for a
  capability that says how far it has got. `onDetach` and `resumeHandle` are
  where a host keeps that work across a page reload. `tableAgent` publishes
  progress through `bridge.progress` and the table's own state.
  
  Use an optional native widget from `@adapttable/<kit>/assistant`, or build
  your own UI and transport. This is the package's initial release; no migration
  from an earlier AdaptTable AI React package is required.

### Patch Changes

- 28b3c3d: Pass hide and column order to the assistant the same way pin already is, and advertise the Started date filter on the AI demo.
- 7159258: Send the table's real aggregation ids and page sizes to the model, repair a refused call twice before showing it, and apply a page move after a restated size so setLimit cannot wipe it.
- e2e22c3: Publish exact AdaptTable runtime dependency versions rather than major-caret
  ranges. Each package resolves the sibling versions it was released with;
  consumers do not need to align package version numbers manually.
- Updated dependencies [38c2e79]
- Updated dependencies [28b3c3d]
- Updated dependencies [7159258]
- Updated dependencies [e2e22c3]
- Updated dependencies [65fcbed]
- Updated dependencies [278a6d5]
- Updated dependencies [3b3de11]
- Updated dependencies [cd45219]
- Updated dependencies [4d05d7b]
- Updated dependencies [cd45219]
- Updated dependencies [4d05d7b]
  - @adapttable/ai@0.1.0
  - @adapttable/react@1.0.0
  - @adapttable/core@3.0.0

## 0.1.0

### Minor Changes

- Bind an AdaptTable AI session from a React table. `tableAgent` publishes
  the live manifest. `useTableAssistant` owns the conversation.
  `@adapttable/ai` stays React-free. Kit widgets stay on
  `@adapttable/<kit>/assistant`.
