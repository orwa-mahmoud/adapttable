---
"@adapttable/cli": minor
---

- `adapttable init` prints an install line that works in a project without the UI library: it names Mantine, Material UI with Emotion, Chakra UI, Ant Design, Radix Themes, Base UI or NG-ZORRO itself, keeps what `package.json` already lists, and picks Mantine 8 on a React older than 19.2. It says whether it found your kit, used the one you named, or fell back to native HTML; names your kit's provider and stylesheet; and links that kit's guide.
- An install line quotes a version range such as `"@mantine/core@>=8 <10"`, so it runs as printed.
- `init` warns ahead of three first-run stops: a UI library older than the adapter accepts, the `ng new` build budget that NG-ZORRO passes with its first table and Angular Material with a few features, and pnpm's install-script check for Ant Design Vue, Vuestic UI and Nuxt UI.
- The Nuxt UI starter gives its table the stacking context Nuxt UI's overlays need, with no Vue warning in the console.
- `adapttable migrate-v6 [paths...] [--check]` upgrades React code to v6, Vue code to 0.13 and Angular code to 0.17. It gives each table the features it needs to look and work as it did (`urlState()`, `search()`, `cards()`, `columnLayout()`, and the row checkboxes in React), moves `urlKey` and `urlAdapter` into `urlState()`, and writes `sortLevels` for `sortBy`, `sortDir` and `setSort`. It edits an Angular template file with its component, and lists each place it leaves with its file, line and reason.
- `migrate-v5` renames `EditingLifecycleExtras` to `EditingOptions` on the Vue kits' `/batch-editing` entries, and in an Angular kit imports it from `@adapttable/angular/features`. Every `migrate-v*` command reads `.mts` and `.cts` files. They also migrate a Vue script whose `generic` attribute holds a `>`, such as `Record<string, unknown>`.
- `--help` parses 7 KB of the cli in place of 142 KB: a command's code is read when that command runs.
