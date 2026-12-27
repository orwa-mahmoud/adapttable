# Nuxt UI Vue table

`@adapttable/nuxt-ui` renders AdaptTable's Vue binding with Nuxt UI components.
The binding owns table state, callbacks and structural Chrome; this kit supplies
the buttons, inputs, selects, checkboxes, popovers, drawers and menus.

## Availability and versions

This is a public package. Install `@adapttable/nuxt-ui`
and its UI-kit peers using [Get started with Vue](./getting-started.md#choose-a-ui-kit),
then complete the application setup below.

Peers: Vue `^3.5.18` and Nuxt UI `^4.11.3`. Nuxt UI 4 is MIT-licensed; the kit
uses the public `@nuxt/ui` package and needs no Pro license or Nuxt server
runtime. Nuxt UI 4.13 and newer need Node.js 22.19 or newer; on Node
22.12–22.18 install `@nuxt/ui@~4.12.2 unifont@0.7.4` in place of
`@nuxt/ui@^4.11.3`.

## Application setup

A plain Vue application follows Nuxt UI's
[Vue installation guide](https://ui.nuxt.com/docs/getting-started/installation/vue):

```ts
// vite.config.ts
import ui from "@nuxt/ui/vite";
import vue from "@vitejs/plugin-vue";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [vue(), ui({ router: false, prose: true })],
  resolve: { dedupe: ["vue", "@nuxt/ui"] },
});
```

Nuxt UI generates theme types when Vite runs. Add its theme aliases to the
application's TypeScript configuration, preserving any existing paths:

```json
{
  "compilerOptions": {
    "paths": {
      "#build/ui/*": ["./node_modules/.nuxt-ui/ui/*"]
    }
  }
}
```

If `vite.config.ts` has a separate TypeScript configuration, add
`"#build/ui": ["./node_modules/.nuxt-ui/ui"]` to that configuration's
`compilerOptions.paths`. Include `auto-imports.d.ts` and `components.d.ts` in
the application configuration when using Nuxt UI's default auto-imports.
Keep these generated files out of source control.

On a clean checkout, run Vite before type checking so the generated files
exist. A Vite `vue-ts` application type-checks first; turn its `build` script
around in `package.json`:

```json
{
  "scripts": {
    "build": "vite build && vue-tsc -b"
  }
}
```

Running those commands in parallel can make the first type check fail.
For full dependency declaration checking, see the
[strict dependency compatibility notes](./getting-started.md#strict-dependency-type-checking).

```ts
// main.ts
import ui from "@nuxt/ui/vue-plugin";
import { createApp } from "vue";
import App from "./App.vue";
import "./main.css";

createApp(App).use(ui).mount("#app");
```

The kit's stylesheet names the Tailwind classes its components use, so it is
imported in the CSS file that loads Tailwind, after Nuxt UI:

```css
/* main.css */
@import "tailwindcss";
@import "@nuxt/ui";
@import "@adapttable/nuxt-ui/styles.css";
```

Give the mounting element in `index.html` `class="isolate"`:

```html
<div id="app" class="isolate"></div>
```

Wrap the application in `UApp`. Nuxt UI's default icons come from
`@iconify-json/lucide`, which the install command adds. Keep Nuxt UI's router
integration when the application uses Vue Router. Nuxt applications use the
official `@nuxt/ui` module instead of the Vue plugin.

```vue
<script setup lang="ts">
import UApp from "@nuxt/ui/components/App.vue";
import { DataTable } from "@adapttable/nuxt-ui";
import { densityChooser } from "@adapttable/nuxt-ui/density";

const people = [{ id: "ada", name: "Ada", team: "Core" }];
</script>

<template>
  <UApp>
    <DataTable
      :data="people"
      :columns="[{ key: 'name', sortable: true }, { key: 'team' }]"
      :row-key="(person) => person.id"
      :features="[densityChooser()]"
    />
  </UApp>
</template>
```

## Nuxt SSR setup

In a Nuxt application, register the Nuxt UI module and transpile the AdaptTable
adapter so its imported Nuxt UI components pass through Nuxt's Vue compiler:

```ts
// nuxt.config.ts
export default defineNuxtConfig({
  modules: ["@nuxt/ui"],
  build: { transpile: ["@adapttable/nuxt-ui"] },
  ui: { prose: true },
  css: ["~/assets/css/main.css"],
});
```

The application's `main.css` imports Tailwind, Nuxt UI and the kit's stylesheet
as shown above. Wrap
the application in `UApp`. Do not install the plain-Vue plugin in Nuxt.
Without adapter transpilation, a production build can succeed but its server
can fail on the first request with `ERR_UNKNOWN_FILE_EXTENSION` for a Nuxt UI
`.vue` component. Verify the built server's rendered HTML and hydration, as
well as the build command's exit status.

## Kit components

| Component            | Entry points      | Renders                                               |
| -------------------- | ----------------- | ----------------------------------------------------- |
| `NuxtEditableCell`   | `/editing`        | An editable cell with Nuxt UI inputs and selects.     |
| `NuxtRowEditActions` | `/editing`        | Edit, save and cancel buttons for one row.            |
| `NuxtBatchEditBar`   | `/editing`        | The unsaved-row count with Save all and Cancel all.   |
| `NuxtFilterField`    | `/filters`        | A filter definition's field with the kit's controls.  |
| `NuxtHeaderFilter`   | `/header-filters` | A column header filter button and its popover.        |
| `PivotPanel`         | `/pivot`          | The pivot axes and measures with Nuxt UI selects.     |
| `TableAssistant`     | `/assistant`      | The optional assistant in a panel, window or drawer.  |
| `AgentApproval`      | `/assistant`      | Proposed row changes with approve and reject buttons. |

## Controls and styling

- Visible controls are Nuxt UI components, styled by the host's Nuxt UI theme
  and Tailwind build.
- Command palette, context menu, side panel, saved views and row reordering
  each come from their own feature entry with Nuxt UI surfaces.
- `classNames` and `data-adapttable-part` attributes are the styling targets;
  the package README lists each control and its target.

The [Vue feature guide](./features.md) covers feature composition and lists every
feature entry point. The package README names the Nuxt UI control behind each
feature.

## Every feature, recorded

Each clip is this kit's own table, recorded on its [demo pages](https://adapttable.orwamahmoud.com/vue/demo/nuxt-ui/).

<!-- kit-clips: vue/nuxt-ui -->
