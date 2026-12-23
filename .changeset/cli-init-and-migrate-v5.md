---
"@adapttable/cli": patch
---

`init` prints an install line that works in a project without the UI library: it names Mantine, Material UI with Emotion, Chakra UI, Ant Design, Radix Themes, Base UI or NG-ZORRO itself, keeps what `package.json` already lists, and picks Mantine 8 on a React older than 19.2. It says whether it found your kit, used the one you named, or fell back to native HTML; names your kit's own provider and stylesheet; links that kit's guide; and warns when your UI library is older than the adapter accepts.

`migrate-v5` renames `EditingLifecycleExtras` to `EditingOptions` on the Vue kits' `/batch-editing` entries, and in an Angular kit imports it from `@adapttable/angular/features`.
