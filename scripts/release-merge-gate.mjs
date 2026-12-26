import { sign } from "node:crypto";
import { appendFile, readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";

/*
 * Merge authorization for main. A pull request merges once its author, or a
 * reviewer who approved its latest commit, holds the role the change needs:
 *
 *   maintainer        ordinary changes                  .github/MAINTAINERS
 *   releaser          the Version Packages PR, release   .github/RELEASERS
 *                     configuration, changelogs and
 *                     published package metadata
 *   repository owner  workflows, actions, this gate,     the repository owner
 *                     CODEOWNERS and both rosters
 *
 * Each role includes the ones below it. The Version Packages branch never
 * counts its author: the release app opens it, and a releaser's approval is
 * what releases.
 */

const STATUS_CONTEXT = "Release merge authorization";
const PAGE_SIZE = 100;
const ROLES = ["contributor", "maintainer", "releaser", "owner"];
const RANK = { maintainer: 1, releaser: 2, owner: 3 };
const NEEDS = {
  [RANK.maintainer]: "Needs approval from a maintainer",
  [RANK.releaser]: "Needs approval from a releaser: release changes",
  [RANK.owner]:
    "Needs approval from the repository owner: workflow or access changes",
};
const ROSTERS = {
  maintainers: ".github/MAINTAINERS",
  releasers: ".github/RELEASERS",
};
const ACCESS_PATH =
  /^(?:\.github\/(?:CODEOWNERS$|MAINTAINERS$|RELEASERS$|workflows\/|actions\/)|scripts\/release-merge-gate\.mjs$)/;
const RELEASE_PATH =
  /^(?:\.changeset\/config\.json$|scripts\/(?:release-|github-releases\.mjs$|packages\.mjs$))/;
const PACKAGE_MANIFEST = /^packages\/[^/]+\/[^/]+\/package\.json$/;
const GITHUB_LOGIN = /^[A-Za-z0-9][A-Za-z0-9-]{0,38}$/;
const APP_TOKEN_PERMISSIONS = { contents: "write", pull_requests: "write" };

function publishedIdentity(manifest) {
  if (!manifest || manifest.private === true) return undefined;
  return JSON.stringify([manifest.name, manifest.version]);
}

function versionScripts(manifest) {
  return JSON.stringify([
    manifest?.scripts?.["version-packages"],
    manifest?.scripts?.release,
    manifest?.scripts?.["release:gated"],
  ]);
}

function paths(file) {
  return [file.filename, file.previous_filename ?? file.filename];
}

function isReleasePath(path) {
  return path.split("/").at(-1) === "CHANGELOG.md" || RELEASE_PATH.test(path);
}

function releasePathChanged(file) {
  const [, previous] = paths(file);
  return (
    paths(file).some(isReleasePath) ||
    ((file.status === "removed" || file.status === "renamed") &&
      /^\.changeset\/[^/]+\.md$/.test(previous))
  );
}

async function releaseMetadataChanged(file, pull, readManifest) {
  const [current, previous] = paths(file);
  const root = current === "package.json" || previous === "package.json";
  if (
    !root &&
    !PACKAGE_MANIFEST.test(current) &&
    !PACKAGE_MANIFEST.test(previous)
  ) {
    return false;
  }
  const oldManifest =
    file.status === "added"
      ? undefined
      : await readManifest(previous, pull.base.sha);
  const newManifest =
    file.status === "removed"
      ? undefined
      : await readManifest(current, pull.head.sha);
  const identity = root ? versionScripts : publishedIdentity;
  return identity(oldManifest) !== identity(newManifest);
}

function isVersionBranch(pull) {
  return pull.head.ref === "changeset-release/" + pull.base.ref;
}

/** The rank a pull request needs, from its metadata and blobs, outside its execution. */
export async function requiredRank(pull, files, readManifest) {
  // GitHub lists at most 3,000 files. A change that cannot be read in full may
  // hold anything, so it needs the highest role.
  if (files.length !== pull.changed_files) return RANK.owner;
  if (
    files.some((file) => paths(file).some((path) => ACCESS_PATH.test(path)))
  ) {
    return RANK.owner;
  }
  if (isVersionBranch(pull) || files.some(releasePathChanged)) {
    return RANK.releaser;
  }
  for (const file of files) {
    if (await releaseMetadataChanged(file, pull, readManifest)) {
      return RANK.releaser;
    }
  }
  return RANK.maintainer;
}

/**
 * The GitHub logins a roster file lists, lowercased. Blank lines and `#`
 * comments are skipped and a leading `@` is optional.
 */
export function parseRoster(text, file) {
  return text
    .split("\n")
    .map((line) => line.replace(/#.*/, "").trim().replace(/^@/, ""))
    .filter((line) => line.length > 0)
    .map((login) => {
      if (!GITHUB_LOGIN.test(login)) {
        throw new Error(file + ": " + login + " is not a GitHub login");
      }
      return login.toLowerCase();
    });
}

function approvers(pull, reviews) {
  const latest = new Map();
  for (const review of reviews) {
    if (["APPROVED", "CHANGES_REQUESTED", "DISMISSED"].includes(review.state)) {
      latest.set(review.user.login.toLowerCase(), review);
    }
  }
  return [...latest.values()]
    .filter(
      (review) =>
        review.state === "APPROVED" &&
        review.commit_id === pull.head.sha &&
        review.user.login !== pull.user.login
    )
    .map((review) => review.user.login);
}

/**
 * The commit status for a pull request: success once its author or an
 * approver of its latest commit holds the rank it needs, pending otherwise.
 */
export function mergeAuthorization({
  pull,
  needed,
  reviews,
  owner,
  maintainers,
  releasers,
}) {
  const rank = (login) => {
    const name = login.toLowerCase();
    if (name === owner.toLowerCase()) return RANK.owner;
    if (releasers.includes(name)) return RANK.releaser;
    if (maintainers.includes(name)) return RANK.maintainer;
    return 0;
  };
  const candidates = [
    ...(isVersionBranch(pull)
      ? []
      : [{ login: pull.user.login, how: "Opened" }]),
    ...approvers(pull, reviews).map((login) => ({ login, how: "Approved" })),
  ];
  const authorized = candidates.find(({ login }) => rank(login) >= needed);
  return authorized
    ? {
        state: "success",
        description:
          authorized.how +
          " by " +
          authorized.login +
          " (" +
          ROLES[rank(authorized.login)] +
          ")",
      }
    : { state: "pending", description: NEEDS[needed] };
}

async function github(token, path, body) {
  const response = await fetch("https://api.github.com" + path, {
    method: body === undefined ? "GET" : "POST",
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: "Bearer " + token,
      "X-GitHub-Api-Version": "2022-11-28",
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    redirect: "error",
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok)
    throw new Error(
      "GitHub request for " + path + " failed with HTTP " + response.status
    );
  return response.json();
}

async function list(token, path) {
  const items = [];
  const separator = path.includes("?") ? "&" : "?";
  for (let page = 1; ; page++) {
    const result = await github(
      token,
      path + separator + "per_page=" + PAGE_SIZE + "&page=" + page
    );
    items.push(...result);
    if (result.length < PAGE_SIZE) return items;
  }
}

function gateApp(env) {
  const missing = [
    "RELEASE_GATE_APP_ID",
    "RELEASE_GATE_INSTALLATION_ID",
    "RELEASE_GATE_PRIVATE_KEY",
  ].filter((name) => !env[name]);
  if (missing.length > 0) {
    throw new Error(
      "The job environment is missing: " +
        missing.join(" ") +
        ". The release gate app cannot issue a token."
    );
  }
  return {
    appId: env.RELEASE_GATE_APP_ID,
    installation: env.RELEASE_GATE_INSTALLATION_ID,
    privateKey: env.RELEASE_GATE_PRIVATE_KEY,
  };
}

async function appToken(
  { appId, installation, privateKey },
  repository,
  permissions
) {
  const encode = (value) =>
    Buffer.from(JSON.stringify(value)).toString("base64url");
  const time = Math.floor(Date.now() / 1000);
  const unsigned =
    encode({ alg: "RS256", typ: "JWT" }) +
    "." +
    encode({ iat: time - 60, exp: time + 480, iss: appId });
  const jwt =
    unsigned +
    "." +
    sign("RSA-SHA256", Buffer.from(unsigned), privateKey).toString("base64url");
  const auth = await github(
    jwt,
    "/app/installations/" + installation + "/access_tokens",
    { repositories: [repository.split("/")[1]], permissions }
  );
  return auth.token;
}

async function readRosters() {
  const rosters = {};
  for (const [name, file] of Object.entries(ROSTERS)) {
    rosters[name] = parseRoster(await readFile(file, "utf8"), file);
  }
  return rosters;
}

/**
 * The open pull requests into `base` whose head is `head`. GitHub's
 * commit-to-pull lookup returns nothing for a commit that lives only in a
 * fork, so open pull requests into `base` are matched by head commit when it
 * comes back empty.
 */
export async function openPullsForHead({ head, base, repository, list }) {
  const repo = "/repos/" + repository;
  const matches = (pull) =>
    pull.state === "open" &&
    pull.head.sha === head &&
    pull.base.ref === base &&
    pull.base.repo.full_name === repository;
  const linked = (await list(repo + "/commits/" + head + "/pulls")).filter(
    matches
  );
  if (linked.length > 0) return linked;
  const open = await list(
    repo + "/pulls?state=open&base=" + encodeURIComponent(base)
  );
  return open.filter(matches);
}

/** Posts the authorization status on the commit the triggering run checked. */
async function report(env) {
  const {
    GITHUB_EVENT_PATH,
    GITHUB_REPOSITORY,
    GITHUB_REPOSITORY_OWNER,
    GITHUB_RUN_ID,
    GITHUB_REF_NAME,
    GH_TOKEN,
  } = env;
  const app = gateApp(env);
  const { maintainers, releasers } = await readRosters();
  const event = JSON.parse(await readFile(GITHUB_EVENT_PATH, "utf8"));
  const repo = "/repos/" + GITHUB_REPOSITORY;
  const head = event.workflow_run.head_sha;
  const pulls = await openPullsForHead({
    head,
    base: GITHUB_REF_NAME,
    repository: GITHUB_REPOSITORY,
    list: (path) => list(GH_TOKEN, path),
  });
  if (pulls.length === 0) {
    console.log(
      "::notice::No open pull request into " +
        GITHUB_REF_NAME +
        " has head " +
        head +
        "; no status to report."
    );
    return;
  }
  const readManifest = async (path, sha) => {
    const file = await github(
      GH_TOKEN,
      repo +
        "/contents/" +
        path.split("/").map(encodeURIComponent).join("/") +
        "?ref=" +
        sha
    );
    if (file.encoding !== "base64")
      throw new Error("Unsupported package manifest encoding for " + path);
    return JSON.parse(Buffer.from(file.content, "base64").toString("utf8"));
  };
  let result;
  for (const candidate of pulls) {
    const path = repo + "/pulls/" + candidate.number;
    const pull = await github(GH_TOKEN, path);
    if (
      pull.state !== "open" ||
      pull.head.sha !== head ||
      pull.base.ref !== GITHUB_REF_NAME
    )
      return;
    const files = await list(GH_TOKEN, path + "/files");
    const reviews = await list(GH_TOKEN, path + "/reviews");
    const needed = await requiredRank(pull, files, readManifest);
    const verdict = mergeAuthorization({
      pull,
      needed,
      reviews,
      owner: GITHUB_REPOSITORY_OWNER,
      maintainers,
      releasers,
    });
    const current = await github(GH_TOKEN, path);
    if (
      current.head.sha !== pull.head.sha ||
      current.base.sha !== pull.base.sha ||
      current.state !== "open"
    )
      return;
    if (result === undefined || verdict.state === "pending") result = verdict;
  }
  const token = await appToken(app, GITHUB_REPOSITORY, { statuses: "write" });
  await github(token, repo + "/statuses/" + head, {
    ...result,
    context: STATUS_CONTEXT,
    target_url:
      "https://github.com/" +
      GITHUB_REPOSITORY +
      "/actions/runs/" +
      GITHUB_RUN_ID,
  });
}

/** Writes the release app's token, masked, to the step's outputs as `token`. */
async function emitAppToken(env) {
  const token = await appToken(
    gateApp(env),
    env.GITHUB_REPOSITORY,
    APP_TOKEN_PERMISSIONS
  );
  process.stdout.write("::add-mask::" + token + "\n");
  await appendFile(env.GITHUB_OUTPUT, "token=" + token + "\n");
}

const COMMANDS = { report, "app-token": emitAppToken };

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const command = COMMANDS[process.argv[2]];
  if (!command) {
    console.error(
      "usage: release-merge-gate.mjs " + Object.keys(COMMANDS).join("|")
    );
    process.exit(2);
  }
  await command(process.env);
}
