import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import ts from 'typescript';
import { describe, expect, it } from 'vitest';

const root = fileURLToPath(new URL('..', import.meta.url));
const packagesDir = join(root, 'packages');

type Manifest = {
  name?: string;
  license?: string;
  type?: string;
  sideEffects?: boolean;
  scripts?: Record<string, string>;
};

type PackageInfo = {
  dir: string;
  name: string;
  manifest: Manifest;
};

const allowedRuntimeEdges: Record<string, readonly string[]> = {
  core: [],
  render: ['core'],
  physics: ['core'],
  audio: ['core'],
  input: ['core'],
  project: [],
  blocks: [],
  behaviors: ['core'],
  exporters: ['core', 'blocks'],
  'plugin-sdk': [],
  editor: [
    'core',
    'render',
    'physics',
    'audio',
    'input',
    'project',
    'blocks',
    'behaviors',
    'plugin-sdk',
  ],
};

const domGlobals = new Set([
  'window',
  'document',
  'navigator',
  'localStorage',
  'HTMLElement',
  'WebGL2RenderingContext',
]);

function readJson(path: string): Manifest {
  return JSON.parse(readFileSync(path, 'utf8')) as Manifest;
}

function listSourceFiles(dir: string): string[] {
  const result: string[] = [];

  const walk = (current: string): void => {
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const path = join(current, entry.name);

      if (entry.isDirectory()) {
        if (entry.name !== 'dist' && entry.name !== 'node_modules') {
          walk(path);
        }
        continue;
      }

      if (entry.name.endsWith('.ts') || entry.name.endsWith('.svelte')) {
        result.push(path);
      }
    }
  };

  walk(dir);

  return result;
}

function importsOf(file: string): string[] {
  const source = readFileSync(file, 'utf8');
  const script = source.replace(/<script[^>]*>([\s\S]*?)<\/script>/g, '$1');
  const sourceFile = ts.createSourceFile(file, script, ts.ScriptTarget.Latest, true);
  const imports: string[] = [];

  const visit = (node: ts.Node): void => {
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
      const specifier = node.moduleSpecifier;

      if (specifier && ts.isStringLiteral(specifier)) {
        imports.push(specifier.text);
      }
    }

    if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword) {
      const [argument] = node.arguments;

      if (argument && ts.isStringLiteral(argument)) {
        imports.push(argument.text);
      }
    }

    ts.forEachChild(node, visit);
  };

  visit(sourceFile);

  return imports;
}

function packageImports(packageDir: string): string[] {
  return listSourceFiles(join(packagesDir, packageDir))
    .flatMap(importsOf)
    .filter((specifier) => specifier.startsWith('@faisca/'));
}

const packages: PackageInfo[] = readdirSync(packagesDir, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => {
    const dir = entry.name;
    const manifest = readJson(join(packagesDir, dir, 'package.json'));

    return { dir, name: manifest.name ?? '', manifest };
  })
  .sort((a, b) => a.dir.localeCompare(b.dir));

describe('package boundaries', () => {
  it('has the expected package names', () => {
    expect(packages.map((pkg) => pkg.name).sort()).toEqual(
      Object.keys(allowedRuntimeEdges)
        .map((dir) => `@faisca/${dir}`)
        .sort(),
    );
  });

  it('only imports packages allowed by the dependency direction', () => {
    for (const pkg of packages) {
      const allowed = new Set((allowedRuntimeEdges[pkg.dir] ?? []).map((dir) => `@faisca/${dir}`));

      for (const specifier of packageImports(pkg.dir)) {
        expect(
          allowed.has(specifier),
          `${pkg.name} must not import ${specifier}. Allowed: ${[...allowed].join(', ') || 'none'}`,
        ).toBe(true);
      }
    }
  });

  it('never lets the runtime packages depend on the editor', () => {
    for (const pkg of packages) {
      if (pkg.dir === 'editor') {
        continue;
      }

      expect(packageImports(pkg.dir)).not.toContain('@faisca/editor');
    }
  });

  it('declares every package as ESM and MIT', () => {
    for (const pkg of packages) {
      expect(pkg.manifest.type, pkg.name).toBe('module');
      expect(pkg.manifest.license, pkg.name).toBe('MIT');
      expect(pkg.manifest.scripts?.build, pkg.name).toBeTruthy();
    }
  });

  it('marks runtime packages as side-effect free', () => {
    for (const pkg of packages) {
      if (pkg.dir === 'editor') {
        continue;
      }

      expect(pkg.manifest.sideEffects, pkg.name).toBe(false);
    }
  });

  it('keeps the core free of DOM types', () => {
    const coreTsconfig = JSON.parse(
      readFileSync(join(packagesDir, 'core', 'tsconfig.json'), 'utf8'),
    ) as { compilerOptions?: { lib?: string[] } };

    expect(coreTsconfig.compilerOptions?.lib).toBeDefined();
    expect(coreTsconfig.compilerOptions?.lib).not.toContain('DOM');
  });

  it('keeps DOM globals out of core source files', () => {
    const found = new Set<string>();

    for (const file of listSourceFiles(join(packagesDir, 'core', 'src'))) {
      const sourceFile = ts.createSourceFile(
        file,
        readFileSync(file, 'utf8'),
        ts.ScriptTarget.Latest,
        true,
      );

      const visit = (node: ts.Node): void => {
        if (ts.isIdentifier(node) && domGlobals.has(node.text)) {
          const parent = node.parent;

          if (!(ts.isPropertyAccessExpression(parent) && parent.name === node)) {
            found.add(node.text);
          }
        }

        ts.forEachChild(node, visit);
      };

      visit(sourceFile);
    }

    expect([...found]).toEqual([]);
  });
});
