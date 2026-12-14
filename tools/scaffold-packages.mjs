import { constants } from 'node:fs';
import { access, mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const packagesDir = join(root, 'packages');
const force = process.argv.includes('--force');

const packages = [
  {
    dir: 'core',
    title: 'Runtime core',
    phase: 1,
    lib: ['ES2022'],
    description: 'Fixed-step loop, ECS, scenes, instances and lifecycle. Never imports the DOM.',
  },
  {
    dir: 'render',
    title: 'WebGL2 renderer',
    phase: 1,
    lib: ['ES2022', 'DOM', 'DOM.Iterable'],
    description: 'Batching, instancing, textures, cameras, sprites and culling.',
  },
  {
    dir: 'physics',
    title: 'Physics',
    phase: 4,
    lib: ['ES2022'],
    description: 'Broadphase, precise collision tests and optional Box2D WASM.',
  },
  {
    dir: 'audio',
    title: 'Audio',
    phase: 4,
    lib: ['ES2022', 'DOM', 'DOM.Iterable'],
    description: 'Web Audio playback, buses, effects and streaming music.',
  },
  {
    dir: 'input',
    title: 'Input',
    phase: 1,
    lib: ['ES2022', 'DOM', 'DOM.Iterable'],
    description: 'Keyboard, mouse, touch and gamepad input with remapping.',
  },
  {
    dir: 'blocks',
    title: 'Blocks compiler',
    phase: 3,
    lib: ['ES2022'],
    description: 'Block definitions, validation and compilation to JavaScript with source maps.',
  },
  {
    dir: 'behaviors',
    title: 'Behaviors',
    phase: 4,
    lib: ['ES2022'],
    description: 'Platformer, top-down, follow, patrol and other reusable behaviors.',
  },
  {
    dir: 'exporters',
    title: 'Exporters',
    phase: 5,
    lib: ['ES2022'],
    description: 'Export pipeline for web, desktop and mobile targets.',
  },
  {
    dir: 'plugin-sdk',
    title: 'Plugin SDK',
    phase: 7,
    lib: ['ES2022'],
    description: 'Public extension API, manifests and capability declarations.',
  },
];

async function exists(path) {
  try {
    await access(path, constants.F_OK);
    return true;
  } catch {
    return false;
  }
}

async function write(path, content) {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, content, 'utf8');
}

for (const pkg of packages) {
  const dir = join(packagesDir, pkg.dir);
  const manifestPath = join(dir, 'package.json');

  if (!force && (await exists(manifestPath))) {
    console.log(`skip  @faisca/${pkg.dir}`);
    continue;
  }

  const manifest = {
    name: `@faisca/${pkg.dir}`,
    version: '0.0.0',
    private: true,
    description: pkg.description,
    license: 'MIT',
    type: 'module',
    sideEffects: false,
    main: './dist/index.js',
    types: './dist/index.d.ts',
    exports: {
      '.': {
        types: './dist/index.d.ts',
        import: './dist/index.js',
      },
    },
    files: ['dist'],
    scripts: {
      build: 'tsc -b',
      clean: 'tsc -b --clean',
    },
  };

  const tsconfig = {
    extends: '../../tsconfig.base.json',
    compilerOptions: {
      composite: true,
      rootDir: 'src',
      outDir: 'dist',
      tsBuildInfoFile: 'dist/.tsbuildinfo',
      lib: pkg.lib,
    },
    include: ['src/**/*.ts'],
  };

  const readme = `# ${manifest.name}\n\n${pkg.description}\n\n**Phase:** ${pkg.phase}.\n**Status:** package boundary reserved; no implementation yet.\n`;

  const source = `/**\n * ${pkg.title}.\n *\n * Reserved for Phase ${pkg.phase}. See docs/ROADMAP.md.\n */\nexport {};\n`;

  await write(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
  await write(join(dir, 'tsconfig.json'), `${JSON.stringify(tsconfig, null, 2)}\n`);
  await write(join(dir, 'README.md'), readme);
  await write(join(dir, 'src', 'index.ts'), source);

  console.log(`create @faisca/${pkg.dir}`);
}
