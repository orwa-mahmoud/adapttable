// @ts-check
import js from "@eslint/js";
import { defineConfig } from "eslint/config";
import tseslint from "typescript-eslint";
import react from "eslint-plugin-react";
import reactHooks from "eslint-plugin-react-hooks";
import jsxA11y from "eslint-plugin-jsx-a11y";
import sonarjs from "eslint-plugin-sonarjs";
import importX from "eslint-plugin-import-x";
import simpleImportSort from "eslint-plugin-simple-import-sort";
import prettier from "eslint-config-prettier";
import globals from "globals";
import vuePlugin from "eslint-plugin-vue";
import vueParser from "vue-eslint-parser";

import {
  BOUNDED_SCROLL_REGION_FILES,
  boundedScrollRegionRule,
} from "./scripts/bounded-scroll-region-rule.mjs";

// The default export types `.configs` as optional and its `recommended` entry
// as a loose config union, neither of which matches the `defineConfig()`
// parameter type. Guard the access and cast (via `unknown`) to a flat config.
const sonarRecommended = /** @type {import("eslint").Linter.Config} */ (
  /** @type {unknown} */ (sonarjs.configs?.recommended ?? {})
);

/**
 * React-specific rules apply to the React binding and adapters, the showcase,
 * and the examples. Framework-neutral packages keep the shared language and
 * quality rules without React-specific checks.
 */
const REACT_SOURCES = [
  "packages/react/**/*.{ts,tsx}",
  "apps/showcase/**/*.{ts,tsx}",
  "examples/**/*.{ts,tsx}",
];

const noninteractiveTabindexOptions =
  jsxA11y.flatConfigs.recommended.rules[
    "jsx-a11y/no-noninteractive-tabindex"
  ][1];

export default defineConfig(
  {
    ignores: [
      "**/dist/**",
      "**/build/**",
      "**/coverage/**",
      "**/.turbo/**",
      "**/node_modules/**",
      "**/.sfc-types/**",
      "reference/**",
      "**/*.config.{js,cjs,mjs}",
      // tsup writes a transient `tsup.config.bundled_<hash>.mjs` while
      // building and deletes it; with lint running alongside build, eslint
      // must never try to read these or it crashes (ENOENT, exit 2).
      "**/*.bundled_*.mjs",
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommendedTypeChecked,
  ...tseslint.configs.stylisticTypeChecked,
  sonarRecommended,
  ...vuePlugin.configs["flat/recommended"].map((config) => ({
    ...config,
    files: ["**/*.vue"],
  })),
  {
    languageOptions: {
      ecmaVersion: 2022,
      globals: { ...globals.browser, ...globals.node },
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
        ecmaFeatures: { jsx: true },
      },
    },
    plugins: {
      react,
      "react-hooks": reactHooks,
      "jsx-a11y": jsxA11y,
      "import-x": /** @type {import("eslint").ESLint.Plugin} */ (
        /** @type {unknown} */ (importX)
      ),
      "simple-import-sort": simpleImportSort,
    },
    rules: {
      "simple-import-sort/imports": "error",
      "simple-import-sort/exports": "error",
      // One statement per module. A file that imports a module's values in
      // one statement and its types in another reads as two dependencies and
      // is reported as duplicated by static analysis; `prefer-inline` merges
      // them the way `consistent-type-imports` already writes new ones.
      "import-x/no-duplicates": ["error", { "prefer-inline": true }],
      "@typescript-eslint/consistent-type-imports": [
        "error",
        { prefer: "type-imports", fixStyle: "inline-type-imports" },
      ],
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
      "@typescript-eslint/no-non-null-assertion": "off",
    },
  },
  {
    // The React rules run only where React does. `version: "detect"` reads the
    // installed `react`, and three lint contexts have none — `@adapttable/cli`
    // `@adapttable/ai` (root) and `@adapttable/server` are React-free on
    // purpose, and root `scripts/`
    // is build tooling — so running them everywhere printed a startup warning
    // per context and fell back to guessing a version.
    //
    // `@adapttable/i18n` is left out too: it carries react only as a dev
    // dependency for its tests and ships no component.
    files: REACT_SOURCES,
    // The showcase's Angular pages are Angular, compiled by Angular's own
    // compiler; React's rules have nothing to say about them.
    ignores: ["apps/showcase/src/angular/**", "apps/showcase/src/vue/**"],
    settings: { react: { version: "detect" } },
    rules: {
      ...react.configs.recommended.rules,
      ...react.configs["jsx-runtime"].rules,
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "warn",
      // TypeScript props are the contract. This rule still fires on
      // intermediate bindings (`const props = applyTableFeatures(incoming)`).
      "react/prop-types": "off",
      ...jsxA11y.flatConfigs.recommended.rules,
    },
  },
  {
    // The packages ship without the React Compiler's output, and an app that
    // uses it compiles its own components around them. Its rules keep the
    // sources ready for it.
    files: ["packages/react/*/src/**/*.{ts,tsx}"],
    ignores: ["**/*.test.{ts,tsx}", "**/*test-utils*"],
    rules: reactHooks.configs["recommended-latest"].rules,
  },
  {
    // The compiler leaves these hooks as they are, and each says why where it
    // stands: an engine that moves in step with the render, and a drawn row
    // measured once as it mounts.
    files: [
      "packages/react/react/src/engine/useTableEngine.ts",
      "packages/react/react/src/source/useFrontendData.ts",
      "packages/react/react/src/source/useServerData.ts",
      "packages/react/react/src/virtual/AutoWindow.tsx",
      "packages/react/react/src/virtual/useVirtualChromeBodyData.ts",
    ],
    rules: { "react-hooks/refs": "off" },
  },
  {
    // TanStack Virtual changes in place; the compiler knows it and steps aside.
    files: ["packages/react/react/src/virtual/useTableVirtualization.ts"],
    rules: { "react-hooks/incompatible-library": "off" },
  },
  {
    // State that arrives after the first paint on purpose: a saved layout read
    // once hydration is over, and the engine of a feature composed later.
    files: [
      "packages/react/react/src/columns/useColumnLayoutStorageState.ts",
      "packages/react/react/src/source/useFrontendData.ts",
    ],
    rules: { "react-hooks/set-state-in-effect": "off" },
  },
  {
    // Keep one project-service shape for Vue TS imports and SFC scripts.
    // Changing this per file extension repeatedly reloads the whole project.
    files: [
      "packages/vue/**/*.{ts,tsx,vue}",
      "apps/showcase/src/vue/**/*.{ts,tsx,vue}",
    ],
    languageOptions: {
      parserOptions: { extraFileExtensions: [".vue"] },
    },
  },
  {
    files: ["**/*.vue"],
    languageOptions: {
      parser: vueParser,
      parserOptions: {
        parser: tseslint.parser,
        extraFileExtensions: [".vue"],
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  {
    // A named, height-bounded native scroll region is keyboard reachable.
    // Keep this role allowance on the seven wrappers, with a companion guard
    // tying the tab stop to the applied height. Lists get no tag allowance.
    files: BOUNDED_SCROLL_REGION_FILES,
    plugins: {
      adapttable: {
        rules: { "bounded-scroll-region": boundedScrollRegionRule },
      },
    },
    rules: {
      "jsx-a11y/no-noninteractive-tabindex": [
        "error",
        {
          ...noninteractiveTabindexOptions,
          roles: [...noninteractiveTabindexOptions.roles, "region"],
        },
      ],
      "adapttable/bounded-scroll-region": "error",
    },
  },
  {
    // Root build tooling (lcov path fixer, shared vitest config) lives
    // outside any package's TS project, so the type-aware rules can't
    // resolve it. Lint it with the syntactic rules only.
    files: ["scripts/**/*.{js,mjs,cjs,ts,mts,tsx}", "vitest.shared.ts"],
    languageOptions: {
      parserOptions: { projectService: false, project: false },
    },
    rules: tseslint.configs.disableTypeChecked.rules,
  },
  {
    // These fixtures exercise typed CommonJS imports. Plain require calls
    // remain forbidden, and the consumer profiles still typecheck strictly.
    files: ["scripts/vue-peer-consumer-fixtures/*.cts"],
    rules: {
      "@typescript-eslint/no-require-imports": [
        "error",
        { allowAsImport: true },
      ],
    },
  },
  {
    files: [
      "**/*.{test,spec}.{ts,tsx}",
      "**/*.gaps.test.{ts,tsx}",
      "**/test/**",
    ],
    rules: {
      "sonarjs/no-duplicate-string": "off",
      "@typescript-eslint/no-explicit-any": "off",
      "@typescript-eslint/no-unsafe-assignment": "off",
      "@typescript-eslint/no-unsafe-member-access": "off",
      "@typescript-eslint/no-unsafe-call": "off",
      "@typescript-eslint/no-unsafe-argument": "off",
      "@typescript-eslint/no-unsafe-return": "off",
      // `act(() => ...)` returns a thenable that tests intentionally don't
      // await in the synchronous fake-timer paths; and adapter methods are
      // passed by reference in test harnesses.
      "@typescript-eslint/no-floating-promises": "off",
      "@typescript-eslint/unbound-method": "off",
      "sonarjs/no-nested-functions": "off",
      "sonarjs/prefer-read-only-props": "off",
    },
  },
  {
    // A kit or an AI binding talks only to its framework binding: a React kit
    // imports `@adapttable/react/…`, a Vue or Angular kit its own binding.
    // Only a binding imports `@adapttable/core`, and it re-exports what the
    // packages above it need, so it can adapt any of it to its framework
    // without touching them. The rule covers their tests and test helpers
    // too: those mount real tables through the binding as well.
    files: [
      "packages/*/adapter-*/**/*.{ts,tsx,vue}",
      "packages/*/ai-{react,vue,angular}/**/*.{ts,tsx,vue}",
    ],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@adapttable/core", "@adapttable/core/*"],
              message:
                "A kit or AI binding imports only from its framework binding (for React, @adapttable/react/…); only a binding imports @adapttable/core.",
            },
          ],
        },
      ],
    },
  },
  prettier
);
