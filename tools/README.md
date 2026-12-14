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
