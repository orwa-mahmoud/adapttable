---
"@adapttable/cli": patch
---

`init` prints an install line that works in a project without the UI library: it names Mantine, Material UI with Emotion, Chakra UI, Ant Design, Radix Themes, Base UI or NG-ZORRO itself, keeps what `package.json` already lists, and picks Mantine 8 on a React older than 19.2. It says whether it found your kit, used the one you named, or fell back to native HTML; names your kit's own provider and stylesheet; and links that kit's guide. It also warns ahead of three first-run stops: a UI library older than the adapter accepts, the `ng new` build budget that NG-ZORRO and Angular Material pass, and pnpm's install-script check for Ant Design Vue, Vuestic UI and Nuxt UI.

`migrate-v5` renames `EditingLifecycleExtras` to `EditingOptions` on the Vue kits' `/batch-editing` entries, and in an Angular kit imports it from `@adapttable/angular/features`. Every `migrate-v*` command now reads `.mts` and `.cts` files.
