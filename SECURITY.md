# Security policy

## Supported versions

Faísca is pre-1.0. Security fixes target `main`; there are no long-term support
branches until 1.0. A release note will state which versions received a fix.

## Reporting a vulnerability

Do not open a public issue. Once the repository is published, use the GitHub
**Security** tab and open a private vulnerability report. If private reporting
is unavailable, open a minimal public issue asking the maintainers for a private
channel and do not include exploit details.

Please include:

- affected version or commit;
- platform, browser and runtime;
- minimal reproduction or project file;
- impact and whether the issue is already public.

We aim to acknowledge reports within three business days and to publish a fix
or mitigation as soon as practical. There is no bug bounty at this stage.

## Scope

Security-sensitive areas include:

- importing untrusted projects, zip files, tilemaps, spritesheets and audio;
- the plugin runtime and its capability model;
- AI providers, API keys and prompt/response handling;
- export packaging, signing and update channels;
- the editor's preview iframe, CSP and file-system access.

## Design rules

- Treat projects, plugins and imported assets as untrusted input.
- Validate paths, sizes and schemas. Reject zip-slip, decompression bombs and
  absolute paths.
- Plugins run in a worker or iframe with declared capabilities; no implicit DOM
  or network access.
- AI keys live in the OS keychain (desktop) or session storage (web), never in
  the project, logs or Git.
- AI responses are validated as an AST and shown as a diff before applying.
- Exported games contain static code: no `eval`, no `new Function`, no remote
  code by default.
- Use a Content Security Policy for the editor and preview; sanitize any HTML.
- Keep dependencies reviewed and the lockfile committed. Pin third-party
  GitHub Actions before 1.0.
- Never commit signing keys, store credentials, tokens or `.env` files.

## Dependency policy

See [THIRD_PARTY.md](THIRD_PARTY.md). Report a suspicious package or license
change privately if it could affect users.
