import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

import {
  mergeAuthorization,
  openPullsForHead,
  parseRoster,
  requiredRank,
} from "./release-merge-gate.mjs";

const manifest = "packages/shared/core/package.json";
const MAINTAINER = 1;
const RELEASER = 2;
const OWNER = 3;

function pull({ author = "dev", branch = "feature", count } = {}) {
  return {
    number: 1,
    changed_files: count,
    user: { login: author },
    base: { ref: "main", sha: "base" },
    head: { ref: branch, sha: "head" },
  };
}

function rank(files, { branch, before, after, count = files.length } = {}) {
  return requiredRank(pull({ branch, count }), files, async (_path, sha) =>
    sha === "base" ? before : after
  );
}

function review(login, state, commit = "head") {
  return { state, commit_id: commit, user: { login } };
}

function verdict(needed, { author, branch, reviews = [] } = {}) {
  return mergeAuthorization({
    pull: pull({ author, branch }),
    needed,
    reviews,
    owner: "Owner",
    maintainers: ["maint"],
    releasers: ["rel"],
  });
}

test("ordinary source changes and added changeset notes need a maintainer", async () => {
  assert.equal(
    await rank([
      { filename: ".changeset/new-work.md", status: "added" },
      { filename: "packages/shared/core/src/index.ts", status: "modified" },
    ]),
    MAINTAINER
  );
});

test("the Version Packages branch, release files and changeset removal need a releaser", async () => {
  assert.equal(await rank([], { branch: "changeset-release/main" }), RELEASER);
  for (const file of [
    { filename: ".changeset/config.json", status: "modified" },
    { filename: "packages/shared/core/CHANGELOG.md", status: "modified" },
    { filename: "scripts/release-detect.mjs", status: "modified" },
    {
      filename: "moved.mjs",
      previous_filename: "scripts/github-releases.mjs",
      status: "renamed",
    },
    { filename: ".changeset/example.md", status: "removed" },
  ])
    assert.equal(await rank([file]), RELEASER, file.filename);
});

test("workflows, actions, the gate and the rosters need the owner across renames", async () => {
  for (const file of [
    { filename: ".github/workflows/other.yml", status: "added" },
    {
      filename: "renamed.yml",
      previous_filename: ".github/workflows/release.yml",
      status: "renamed",
    },
    { filename: ".github/actions/setup-pnpm/action.yml", status: "modified" },
    { filename: "scripts/release-merge-gate.mjs", status: "modified" },
    { filename: ".github/CODEOWNERS", status: "modified" },
    { filename: ".github/MAINTAINERS", status: "modified" },
    { filename: ".github/RELEASERS", status: "modified" },
  ])
    assert.equal(await rank([file]), OWNER, file.filename);
});

test("dependency edits need a maintainer while public package versions need a releaser", async () => {
  const before = { name: "@example/core", version: "1.0.0" };
  const file = [{ filename: manifest, status: "modified" }];
  assert.equal(
    await rank(file, {
      before,
      after: { ...before, dependencies: { example: "^2" } },
    }),
    MAINTAINER
  );
  for (const after of [
    { ...before, version: "1.1.0" },
    { ...before, private: true },
  ]) {
    assert.equal(await rank(file, { before, after }), RELEASER);
  }
});

test("a private package version change needs a maintainer and a new public package a releaser", async () => {
  const before = { name: "@example/core", version: "1.0.0", private: true };
  assert.equal(
    await rank([{ filename: manifest, status: "modified" }], {
      before,
      after: { ...before, version: "1.1.0" },
    }),
    MAINTAINER
  );
  assert.equal(
    await rank([{ filename: manifest, status: "added" }], {
      after: { name: "@example/core", version: "1.0.0" },
    }),
    RELEASER
  );
});

test("changing the root publishing command needs a releaser", async () => {
  assert.equal(
    await rank([{ filename: "package.json", status: "modified" }], {
      before: { scripts: { "release:gated": "old" } },
      after: { scripts: { "release:gated": "new" } },
    }),
    RELEASER
  );
});

test("a change GitHub cannot list in full needs the repository owner", async () => {
  const needed = await rank([{ filename: "docs/a.md", status: "modified" }], {
    count: 3001,
  });
  assert.equal(needed, OWNER);
  assert.equal(verdict(needed, { author: "Owner" }).state, "success");
  assert.equal(verdict(needed, { author: "Rel" }).state, "pending");
});

test("a maintainer's own ordinary change is authorized by its author", () => {
  assert.deepEqual(verdict(MAINTAINER, { author: "Maint" }), {
    state: "success",
    description: "Opened by Maint (maintainer)",
  });
});

test("a collaborator's change waits for a maintainer's approval of the latest commit", () => {
  const pending = {
    state: "pending",
    description: "Needs approval from a maintainer",
  };
  assert.deepEqual(verdict(MAINTAINER), pending);
  assert.deepEqual(
    verdict(MAINTAINER, { reviews: [review("dev2", "APPROVED")] }),
    pending
  );
  assert.deepEqual(
    verdict(MAINTAINER, { reviews: [review("maint", "APPROVED", "older")] }),
    pending
  );
  assert.deepEqual(
    verdict(MAINTAINER, { reviews: [review("maint", "APPROVED")] }),
    { state: "success", description: "Approved by maint (maintainer)" }
  );
});

test("a reviewer's latest decision replaces their approval", () => {
  for (const later of ["CHANGES_REQUESTED", "DISMISSED"]) {
    assert.equal(
      verdict(MAINTAINER, {
        reviews: [review("maint", "APPROVED"), review("maint", later)],
      }).state,
      "pending"
    );
  }
  assert.equal(
    verdict(MAINTAINER, {
      reviews: [review("maint", "APPROVED"), review("maint", "COMMENTED")],
    }).state,
    "success"
  );
});

test("the Version Packages branch ignores its author and needs a releaser's approval", () => {
  const branch = "changeset-release/main";
  assert.deepEqual(verdict(RELEASER, { author: "Owner", branch }), {
    state: "pending",
    description: "Needs approval from a releaser: release changes",
  });
  assert.equal(
    verdict(RELEASER, { branch, reviews: [review("maint", "APPROVED")] }).state,
    "pending"
  );
  assert.deepEqual(
    verdict(RELEASER, { branch, reviews: [review("rel", "APPROVED")] }),
    { state: "success", description: "Approved by rel (releaser)" }
  );
});

test("owner-level changes pass only for the owner", () => {
  assert.deepEqual(verdict(OWNER, { author: "rel" }), {
    state: "pending",
    description:
      "Needs approval from the repository owner: workflow or access changes",
  });
  assert.deepEqual(
    verdict(OWNER, { author: "rel", reviews: [review("owner", "APPROVED")] }),
    { state: "success", description: "Approved by owner (owner)" }
  );
  assert.deepEqual(verdict(OWNER, { author: "OWNER" }), {
    state: "success",
    description: "Opened by OWNER (owner)",
  });
});

function openPull(
  number,
  sha,
  { base = "main", repo = "o/r", state = "open" } = {}
) {
  return {
    number,
    state,
    head: { sha },
    base: { ref: base, repo: { full_name: repo } },
  };
}

function lookup(responses) {
  const asked = [];
  return {
    asked,
    find: (head) =>
      openPullsForHead({
        head,
        base: "main",
        repository: "o/r",
        list: async (path) => {
          asked.push(path);
          return responses[path] ?? [];
        },
      }),
  };
}

test("a same-repository pull request is found from its head commit", async () => {
  const { asked, find } = lookup({
    "/repos/o/r/commits/abc/pulls": [
      openPull(7, "abc"),
      openPull(8, "abc", { state: "closed" }),
      openPull(9, "abc", { base: "next" }),
    ],
  });
  assert.deepEqual(
    (await find("abc")).map((pull) => pull.number),
    [7]
  );
  assert.deepEqual(asked, ["/repos/o/r/commits/abc/pulls"]);
});

test("a fork's pull request is found among the open pull requests into the base", async () => {
  const { asked, find } = lookup({
    "/repos/o/r/pulls?state=open&base=main": [
      openPull(5, "other"),
      openPull(6, "fork"),
      openPull(7, "fork", { repo: "someone/r" }),
    ],
  });
  assert.deepEqual(
    (await find("fork")).map((pull) => pull.number),
    [6]
  );
  assert.deepEqual(asked, [
    "/repos/o/r/commits/fork/pulls",
    "/repos/o/r/pulls?state=open&base=main",
  ]);
});

test("a head no open pull request carries finds nothing", async () => {
  assert.deepEqual(await lookup({}).find("gone"), []);
});

test("a roster lists its logins lowercased, skipping comments and an optional @", () => {
  assert.deepEqual(
    parseRoster(
      "# maintainers\n\n  @Ali-Mhd-Molhem  # since 2026\nzach\n",
      "R"
    ),
    ["ali-mhd-molhem", "zach"]
  );
  assert.throws(
    () => parseRoster("zach shallbetter\n", "R"),
    /R: zach shallbetter is not a GitHub login/
  );
});

test("the shipped rosters parse and the release roster names a releaser", async () => {
  const roster = async (file) =>
    parseRoster(await readFile(file, "utf8"), file);
  assert.ok(Array.isArray(await roster(".github/MAINTAINERS")));
  assert.ok((await roster(".github/RELEASERS")).length > 0);
});

test("the entry point names its commands", () => {
  const run = spawnSync(process.execPath, ["scripts/release-merge-gate.mjs"], {
    encoding: "utf8",
  });
  assert.equal(run.status, 2);
  assert.match(run.stderr, /report\|app-token/);
});
