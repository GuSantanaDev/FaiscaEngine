---
name: security-plugins
description: Use when working on plugins, project import, network, AI or release security.
---

# Security and plugins

- Treat projects, plugins, zip files, assets and AI output as untrusted input.
- Reject path traversal, absolute paths, case-only collisions, oversized inputs
  and decompression bombs. Validate schemas and limits at the boundary.
- Plugins run in a worker or iframe with declared capabilities. No implicit DOM,
  filesystem or network access. Messages are validated and time-limited.
- AI keys live in the OS keychain (desktop) or session storage (web), never in
  the project, logs or Git. AI output is validated as an AST and shown as a diff
  before applying.
- Exported games contain static code: no `eval`, no `new Function`, no remote
  code by default. Use a CSP for the editor and preview; sanitize HTML.
- Importing a project must not auto-run scripts or plugins. Warn clearly when a
  project contains code.
- Supply chain: keep the lockfile committed, review dependencies, update with
  Dependabot, pin third-party GitHub Actions before 1.0 and enforce the license
  policy.
- Plugin signing and a registry come later; design the capability manifest and
  revocation path now.
- Never commit signing keys, store credentials, tokens or `.env` files.
- Test with malicious zip fixtures, malformed project files, fuzzed importers
  and sandbox-escape attempts.
- Report vulnerabilities privately; do not open a public exploit issue.
- When in doubt, deny the capability and ask for an explicit user action.
