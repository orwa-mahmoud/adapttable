# Governance

## Maintainers and release ownership

| Role             | Who                                                      | Responsibility                                                              |
| ---------------- | -------------------------------------------------------- | --------------------------------------------------------------------------- |
| Repository owner | [@orwa-mahmoud](https://github.com/orwa-mahmoud)         | Product direction, workflows, merge roles, npm publish, security advisories |
| Releaser         | listed in [`.github/RELEASERS`](./.github/RELEASERS)     | Approves and merges the Version Packages PR and release changes             |
| Maintainer       | listed in [`.github/MAINTAINERS`](./.github/MAINTAINERS) | Merges their own pull requests and approves others' ordinary changes        |

Every pull request into `main` needs the `Release merge authorization` check,
which passes once the author, or a reviewer who approved the latest commit,
holds the role the change needs:

| Change                                                                                                    | Role                 |
| --------------------------------------------------------------------------------------------------------- | -------------------- |
| Ordinary changes                                                                                          | a maintainer         |
| The Version Packages PR, release configuration, changelogs, published package metadata, changeset removal | a releaser           |
| Workflows, actions, the merge gate, `CODEOWNERS` and both role files                                      | the repository owner |

Each role holds the rights of the roles below it. A push after an approval
returns the check to pending until the new commit is approved.

## Release path

1. Merging a PR with a changeset opens (or updates) the **Version Packages**
   PR through the `Release` workflow's version job.
2. A releaser approves and merges the **Version Packages** PR. The publish job runs
   `pnpm release:gated` automatically and authenticates to
   npm with **GitHub OIDC trusted publishing** — no `NPM_TOKEN` /
   `NODE_AUTH_TOKEN` is used.
3. Provenance attestations are generated automatically when trusted publishing
   is configured for each package on npmjs.com.

### Owner steps before the first OIDC publish

These cannot be automated from the repository:

1. On npmjs.com, for every published `@adapttable/*` package, add a trusted
   publisher: GitHub → `orwa-mahmoud` / `adapttable`, workflow filename
   `release.yml`, no environment.
2. Keep organization 2FA enforced.
3. Add a second trusted owner on the npm org/account.
4. Keep an offline recovery note for the npm account (not in this repository).

Until those are done, the publish job will fail with an authentication error —
that is expected and safer than a long-lived write token.

## Security response targets

| Step                                                                         | Target                                            |
| ---------------------------------------------------------------------------- | ------------------------------------------------- |
| Initial acknowledgement of a private advisory                                | within **72 hours**                               |
| Triage (affected / not affected, severity)                                   | within **7 days** of acknowledgement              |
| Fix or mitigation for a confirmed high/critical issue in a supported release | within **30 days**, coordinated with the reporter |

See [SECURITY.md](./SECURITY.md) for how to report.
