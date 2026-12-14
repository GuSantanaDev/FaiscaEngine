# Tools

Development scripts that support the monorepo.

## scaffold-packages.mjs

Creates the standard `package.json`, `tsconfig.json`, `src/index.ts` and
`README.md` for a runtime package. It is idempotent and skips existing packages
unless `--force` is passed.

```bash
node tools/scaffold-packages.mjs
node tools/scaffold-packages.mjs --force
```

The package map lives in the script. A new package also needs an entry in the
root `tsconfig.json`, the architecture test and an ADR if it changes the
dependency direction.

## ci-install.mjs

Runs `pnpm install --frozen-lockfile` in CI. It streams the output and, when the
install fails, publishes the last lines in the job summary and a GitHub
annotation. This keeps an install failure diagnosable without access to the raw
job log.

## benchmark-sprites.mjs

Drives the editor's 10,000-sprite demo in a Chromium-based browser over the
DevTools protocol and prints a JSON report with the GPU, flags, viewport and
three measurements. It bypasses Chromium's GPU driver blocklist by default so a
blocked-but-working GPU is measured; pass `--stock` to measure the browser's
default configuration instead.

```bash
pnpm --filter @faisca/editor build
pnpm --filter @faisca/editor preview
pnpm bench:sprites -- --runs 3 \
  --json docs/reports/phase-1-hardware.json \
  --screenshot docs/reports/phase-1-hardware.png
```

The script needs Node 24+ (global `fetch` and `WebSocket`) and a local Edge or
Chrome. Use `--browser <path>` or `FAISCA_BENCH_BROWSER` when it is installed in
a non-standard location. It is a manual developer tool; CI runners are not
authoritative for frame rate. Pause other animated tabs before measuring.

On older GPUs Chromium may blocklist the driver and fall back to SwiftShader.
The default flags force hardware where possible; `--stock` measures the
browser's real default and can be much slower. Publish both when they differ.
