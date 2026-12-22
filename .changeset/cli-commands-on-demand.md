---
"@adapttable/cli": patch
---

`adapttable` reads a command's code when that command runs. `--help` parses 7 KB of the cli in place of 142 KB, and `init` and each `migrate-v*` command start without the other commands' code.
