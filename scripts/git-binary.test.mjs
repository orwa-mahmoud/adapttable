import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { isAbsolute, join } from "node:path";
import { describe, it } from "node:test";

import { GIT_CANDIDATES, gitBinary, outsideGitHook } from "./git-binary.mjs";

describe("git binary resolution", () => {
  it("only ever considers absolute paths", () => {
    assert.ok(GIT_CANDIDATES.length > 0);
    for (const candidate of GIT_CANDIDATES) {
      assert.ok(
        isAbsolute(candidate),
        `${candidate} is not absolute — PATH lookups are the thing this avoids`
      );
    }
  });

  it("returns a candidate that actually runs", () => {
    const git = gitBinary();
    assert.ok(GIT_CANDIDATES.includes(git));
    const version = execFileSync(git, ["--version"], { encoding: "utf8" });
    assert.match(version, /^git version /);
  });

  it("answers the same path on a second call", () => {
    assert.equal(gitBinary(), gitBinary());
  });
});

describe("the environment a hook hands its children", () => {
  it("lets git work in the folder it is started in, not in the pushed repository", () => {
    const scratch = realpathSync(mkdtempSync(join(tmpdir(), "git-hook-")));
    const git = (cwd, args, env) =>
      execFileSync(gitBinary(), args, {
        cwd,
        encoding: "utf8",
        env: outsideGitHook(env),
      }).trim();
    try {
      const [pushed, fixture] = ["pushed", "fixture"].map((name) => {
        git(scratch, ["init", name], process.env);
        return join(scratch, name);
      });
      // What git sets for the hook of a push from a linked worktree.
      const hook = { ...process.env, GIT_DIR: join(pushed, ".git") };
      assert.equal(
        git(fixture, ["rev-parse", "--absolute-git-dir"], hook),
        join(fixture, ".git")
      );
    } finally {
      rmSync(scratch, { recursive: true, force: true });
    }
  });
});
