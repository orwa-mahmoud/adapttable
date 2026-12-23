---
"@adapttable/cli": minor
---

`adapttable init` prints the install command for the package manager your project uses inside a pnpm, Yarn, npm or Bun workspace, where the lockfile sits in the root, and reads the `packageManager` field of `package.json`. `--help` works after any command without running it, `--version` prints the CLI's version, and `--kit=<kit>` works like `--kit <kit>`. `runInit` takes an optional `packageManager`.
