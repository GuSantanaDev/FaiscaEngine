# @faisca/editor

The Faísca editor. Phase 0 contains the accessible Svelte 5 shell and bilingual
interface. Phase 1 adds the runtime demo: 10,000 moving sprites on the real
fixed-step loop, camera input, live statistics and a 6 s benchmark. The editor
still cannot create, save or export games; that starts in Phase 2.

## Commands

```bash
pnpm --filter @faisca/editor dev
pnpm --filter @faisca/editor build
pnpm --filter @faisca/editor preview
pnpm --filter @faisca/editor check
```

`pnpm dev` from the repository root is a shortcut for the first command. With
the preview running, `pnpm bench:sprites` measures the demo in Edge or Chrome;
see [tools/README.md](../../tools/README.md).
