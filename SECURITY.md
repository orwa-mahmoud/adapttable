# Security Policy

## Supported versions

Security fixes are applied to the latest release of the current major. We
recommend staying on the latest published version of each `@adapttable/*`
package.

## Reporting a vulnerability

Please **do not open a public issue** for security vulnerabilities.

Instead, report privately via GitHub's
[**Report a vulnerability**](https://github.com/orwa-mahmoud/adapttable/security/advisories/new)
flow (Security → Advisories). If that is unavailable, you can open a regular
issue asking the maintainers to contact you, without disclosing details.

When reporting, please include:

- The affected package(s) and version(s).
- A description of the vulnerability and its impact.
- Steps to reproduce or a proof of concept, if available.

Response targets (acknowledgement, triage, fix windows) are in
[GOVERNANCE.md](./GOVERNANCE.md). Once a fix is ready we will coordinate a
release and credit you in the advisory unless you prefer to remain anonymous.

## Scope

AdaptTable is a table library for React, Vue and Angular: it renders data you
give it and syncs table state to the URL. The tables make no network requests of
their own. The most relevant classes of issue are therefore:

- **Rendering untrusted data** (XSS), in cells, exports and formulas.
- **URL state**, which anyone can write into a link, and `@adapttable/server`,
  which turns that link into a query your backend runs.
- **The AI packages**, which send what your configuration allows to the endpoint
  you name, and let a model act on the table within the permissions you give it.

Reports in those areas are especially welcome.
