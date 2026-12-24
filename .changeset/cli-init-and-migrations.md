---
"@adapttable/cli": minor
---

- `adapttable init` prints an install line that works in a project without the UI library: it names Mantine, Material UI with Emotion, Chakra UI, Ant Design, Radix Themes, Base UI or NG-ZORRO itself, keeps what `package.json` already lists, and picks Mantine 8 on a React older than 19.2. It says whether it found your kit, used the one you named, or fell back to native HTML; names your kit's provider and stylesheet; and links that kit's guide.
- An install line quotes a version range such as `"@mantine/core@>=8 <10"`, so it runs as printed.
- `init` warns ahead of three first-run stops: a UI library older than the adapter accepts, the `ng new` build budget that NG-ZORRO and Angular Material pass, and pnpm's install-script check for Ant Design Vue, Vuestic UI and Nuxt UI.
- The Nuxt UI starter gives its table the stacking context Nuxt UI's overlays need, with no Vue warning in the console.
- `adapttable migrate-column-layout [paths...] [--check]` prepares Vue and Angular code for the release where a passed column layout is applied by a layout feature. It adds `columnLayout()` to each table that passes a layout without such a feature, and lists each table it cannot settle, with its file, line and reason, such as one whose `features` are written in the template of a Vue component without `<script setup>`.
- `migrate-v5` renames `EditingLifecycleExtras` to `EditingOptions` on the Vue kits' `/batch-editing` entries, and in an Angular kit imports it from `@adapttable/angular/features`. Every `migrate-v*` command reads `.mts` and `.cts` files. They also migrate a Vue script whose `generic` attribute holds a `>`, such as `Record<string, unknown>`.
- `--help` parses 7 KB of the cli in place of 142 KB: a command's code is read when that command runs.
