#!/usr/bin/env node
/**
 * Reproducible 10,000-sprite benchmark for the editor runtime demo.
 *
 * Prerequisites:
 *   pnpm --filter @faisca/editor build
 *   pnpm --filter @faisca/editor preview
 *   pnpm bench:sprites
 *
 * The script drives a Chromium-based browser over the DevTools protocol. By
 * default it asks the browser to use the real GPU and to ignore the driver
 * blocklist; pass --stock to measure the browser's default configuration.
 * The JSON report records the browser, GPU, flags, viewport and every run.
 */

import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

const DEFAULT_URL = 'http://localhost:4173/';
const DEFAULT_RUNS = 3;
const DEFAULT_SPRITES = 10_000;
const DEFAULT_PORT = 9223;

const WINDOWS_GPU_FLAGS = [
  '--enable-gpu',
  '--ignore-gpu-blocklist',
  '--use-angle=d3d11',
  '--disable-gpu-driver-bug-workarounds',
];

const OTHER_GPU_FLAGS = ['--enable-gpu', '--ignore-gpu-blocklist'];

const sleep = (milliseconds) =>
  new Promise((resolvePromise) => setTimeout(resolvePromise, milliseconds));

function printUsage() {
  console.log(`Usage: node tools/benchmark-sprites.mjs [options]

Options:
  --url <url>          Preview URL (default: ${DEFAULT_URL})
  --browser <path>     Chromium-based browser executable
  --runs <count>       Measurement runs (default: ${DEFAULT_RUNS})
  --sprites <count>    1,000, 5,000 or 10,000 (default: ${DEFAULT_SPRITES})
  --port <port>        DevTools protocol port (default: ${DEFAULT_PORT})
  --stock              Do not add GPU blocklist bypass flags
  --json <path>        Save the JSON report
  --screenshot <path>  Save a full-page PNG after the last run
  --help               Show this help

The browser is discovered from common Edge/Chrome install paths. Override it
with --browser or FAISCA_BENCH_BROWSER.`);
}

function parseArguments(argv) {
  const options = {
    url: DEFAULT_URL,
    browser: process.env.FAISCA_BENCH_BROWSER ?? null,
    runs: DEFAULT_RUNS,
    sprites: DEFAULT_SPRITES,
    port: DEFAULT_PORT,
    stock: false,
    json: null,
    screenshot: null,
    help: false,
  };

  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];

    switch (argument) {
      case '--url':
        options.url = argv[(index += 1)];
        break;
      case '--browser':
        options.browser = argv[(index += 1)];
        break;
      case '--runs':
        options.runs = Number(argv[(index += 1)]);
        break;
      case '--sprites':
        options.sprites = Number(argv[(index += 1)]);
        break;
      case '--port':
        options.port = Number(argv[(index += 1)]);
        break;
      case '--stock':
        options.stock = true;
        break;
      case '--json':
        options.json = argv[(index += 1)];
        break;
      case '--screenshot':
        options.screenshot = argv[(index += 1)];
        break;
      case '--help':
      case '-h':
        options.help = true;
        break;
      default:
        throw new Error(`Unknown argument: ${argument}`);
    }
  }

  if (!options.url) {
    throw new Error('--url needs a value.');
  }

  if (options.json === undefined || options.screenshot === undefined) {
    throw new Error('--json and --screenshot need a value.');
  }

  if (!Number.isInteger(options.runs) || options.runs < 1) {
    throw new Error('--runs must be a positive integer.');
  }

  if (!Number.isInteger(options.sprites) || options.sprites < 1) {
    throw new Error('--sprites must be a positive integer.');
  }

  if (!Number.isInteger(options.port) || options.port < 1 || options.port > 65535) {
    throw new Error('--port must be a valid TCP port.');
  }

  return options;
}

function browserCandidates() {
  const env = process.env;

  if (process.platform === 'win32') {
    const programFiles = env.ProgramFiles ?? 'C:\\Program Files';
    const programFilesX86 = env['ProgramFiles(x86)'] ?? 'C:\\Program Files (x86)';
    const localAppData = env.LOCALAPPDATA ?? '';

    return [
      env.FAISCA_BENCH_BROWSER,
      join(programFilesX86, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
      join(programFiles, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
      join(programFiles, 'Google', 'Chrome', 'Application', 'chrome.exe'),
      join(programFilesX86, 'Google', 'Chrome', 'Application', 'chrome.exe'),
      join(localAppData, 'Google', 'Chrome', 'Application', 'chrome.exe'),
    ].filter(Boolean);
  }

  if (process.platform === 'darwin') {
    return [
      env.FAISCA_BENCH_BROWSER,
      '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
      '/Applications/Chromium.app/Contents/MacOS/Chromium',
    ].filter(Boolean);
  }

  return [
    env.FAISCA_BENCH_BROWSER,
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/microsoft-edge',
    '/usr/bin/microsoft-edge-stable',
  ].filter(Boolean);
}

function findBrowser(requested) {
  if (requested) {
    if (!existsSync(requested)) {
      throw new Error(`Browser not found: ${requested}`);
    }

    return requested;
  }

  const candidate = browserCandidates().find((path) => existsSync(path));

  if (!candidate) {
    throw new Error(
      'No Chromium-based browser found. Pass --browser <path> or set FAISCA_BENCH_BROWSER.',
    );
  }

  return candidate;
}

async function waitForServer(url) {
  let response;

  try {
    response = await fetch(url);
  } catch {
    response = null;
  }

  if (!response?.ok) {
    throw new Error(
      `Preview is not reachable at ${url}. Start it with: pnpm --filter @faisca/editor preview`,
    );
  }
}

async function findPageTarget(port, url) {
  const host = new URL(url).host;

  for (let attempt = 0; attempt < 100; attempt += 1) {
    try {
      const response = await fetch(`http://127.0.0.1:${port}/json/list`);

      if (response.ok) {
        const targets = await response.json();
        const page = targets.find((target) => target.type === 'page' && target.url.includes(host));

        if (page) {
          return page;
        }
      }
    } catch {
      // The browser is still starting.
    }

    await sleep(250);
  }

  throw new Error('Browser DevTools target did not appear.');
}

function connect(webSocketUrl) {
  return new Promise((resolvePromise, reject) => {
    const socket = new WebSocket(webSocketUrl);
    const pending = new Map();
    let nextId = 0;

    socket.addEventListener('message', (event) => {
      const message = JSON.parse(event.data);

      if (message.id === undefined) {
        return;
      }

      const entry = pending.get(message.id);
      pending.delete(message.id);

      if (message.error) {
        entry?.reject(new Error(JSON.stringify(message.error)));
      } else {
        entry?.resolve(message.result);
      }
    });

    socket.addEventListener('open', () => {
      resolvePromise({
        send(method, params = {}) {
          return new Promise((resolveCall, rejectCall) => {
            const id = (nextId += 1);
            pending.set(id, { resolve: resolveCall, reject: rejectCall });
            socket.send(JSON.stringify({ id, method, params }));
          });
        },
        close() {
          socket.close();
        },
      });
    });

    socket.addEventListener('error', reject, { once: true });
  });
}

async function evaluate(client, expression) {
  let lastError;

  for (let attempt = 0; attempt < 20; attempt += 1) {
    try {
      const result = await client.send('Runtime.evaluate', {
        expression,
        awaitPromise: true,
        returnByValue: true,
      });

      if (result.exceptionDetails) {
        throw new Error(JSON.stringify(result.exceptionDetails));
      }

      return result.result.value;
    } catch (error) {
      lastError = error;

      if (!/execution context|Cannot find/i.test(String(error))) {
        throw error;
      }

      await sleep(250);
    }
  }

  throw lastError;
}

function pageScript(sprites, runs) {
  return `(async () => {
    const sleep = (milliseconds) =>
      new Promise((resolvePromise) => setTimeout(resolvePromise, milliseconds));

    const waitFor = async (predicate, timeoutMs) => {
      const start = performance.now();

      while (performance.now() - start < timeoutMs) {
        const value = predicate();

        if (value) {
          return value;
        }

        await sleep(100);
      }

      return null;
    };

    const runtimeTab = await waitFor(
      () => document.querySelector('[data-action="runtime-tab"]'),
      15000,
    );

    if (runtimeTab) {
      runtimeTab.click();
    }

    const measureButton = await waitFor(
      () => document.querySelector('[data-action="measure"]'),
      15000,
    );

    if (!measureButton || !document.querySelector('canvas')) {
      return { error: 'Runtime demo did not become ready.' };
    }

    const select = document.querySelector('[data-role="sprite-count"]');
    const targetSprites = ${JSON.stringify(sprites)};

    if (select && select.value !== String(targetSprites)) {
      select.value = String(targetSprites);
      select.dispatchEvent(new Event('change', { bubbles: true }));
      await sleep(800);
    }

    const results = [];

    for (let run = 1; run <= ${runs}; run += 1) {
      measureButton.click();
      await sleep(300);
      await waitFor(() => !document.querySelector('[data-role="result"]'), 2000);
      const node = await waitFor(
        () => document.querySelector('[data-role="result"]'),
        15000,
      );

      if (!node) {
        results.push({ run, error: 'Measurement timed out.' });
        break;
      }

      const data = node.dataset;
      results.push({
        run,
        sprites: Number(data.sprites),
        frames: Number(data.frames),
        seconds: Number(data.seconds),
        fps: Number(data.fps),
        frameP50Ms: Number(data.frameP50),
        frameP95Ms: Number(data.frameP95),
        cpuP50Ms: Number(data.cpuP50),
        cpuP95Ms: Number(data.cpuP95),
        drawCalls: Number(data.drawCalls),
        culled: Number(data.culled),
      });

      await sleep(750);
    }

    const canvas = document.querySelector('canvas');
    const gl = canvas?.getContext('webgl2');
    const debug = gl?.getExtension('WEBGL_debug_renderer_info');

    return {
      url: location.href,
      userAgent: navigator.userAgent,
      visibility: document.visibilityState,
      focused: document.hasFocus(),
      viewport: {
        width: innerWidth,
        height: innerHeight,
        dpr: devicePixelRatio,
      },
      canvas: canvas
        ? {
            cssWidth: canvas.clientWidth,
            cssHeight: canvas.clientHeight,
            bufferWidth: canvas.width,
            bufferHeight: canvas.height,
          }
        : null,
      hardware: {
        cores: navigator.hardwareConcurrency,
        memoryGb: navigator.deviceMemory ?? null,
      },
      gpu: gl
        ? {
            vendor: gl.getParameter(gl.VENDOR),
            renderer: gl.getParameter(gl.RENDERER),
            unmaskedVendor: debug ? gl.getParameter(debug.UNMASKED_VENDOR_WEBGL) : null,
            unmaskedRenderer: debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : null,
            version: gl.getParameter(gl.VERSION),
          }
        : null,
      results,
    };
  })()`;
}

async function main() {
  const options = parseArguments(process.argv.slice(2));

  if (options.help) {
    printUsage();
    return;
  }

  await waitForServer(options.url);

  const browser = findBrowser(options.browser);
  const gpuFlags = options.stock
    ? []
    : process.platform === 'win32'
      ? WINDOWS_GPU_FLAGS
      : OTHER_GPU_FLAGS;
  const profile = await mkdtemp(join(tmpdir(), 'faisca-benchmark-'));
  const args = [
    `--remote-debugging-port=${options.port}`,
    `--user-data-dir=${profile}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-sync',
    '--disable-background-networking',
    ...gpuFlags,
    '--new-window',
    options.url,
  ];

  const child = spawn(browser, args, { stdio: 'ignore' });
  let client = null;

  try {
    const target = await findPageTarget(options.port, options.url);
    client = await connect(target.webSocketDebuggerUrl);

    await client.send('Page.enable');
    await client.send('Runtime.enable');
    await client.send('Page.bringToFront');
    await sleep(1000);

    const page = await evaluate(client, pageScript(options.sprites, options.runs));
    const report = {
      generatedAt: new Date().toISOString(),
      protocol: {
        warmupSeconds: 2,
        measureSeconds: 6,
        runs: options.runs,
        requestedSprites: options.sprites,
      },
      browser: {
        executable: browser,
        stock: options.stock,
        flags: gpuFlags,
      },
      page,
    };

    if (options.screenshot) {
      const metrics = await client.send('Page.getLayoutMetrics');
      const content = metrics.cssContentSize ?? metrics.contentSize;
      const capture = await client.send('Page.captureScreenshot', {
        format: 'png',
        captureBeyondViewport: true,
        clip: { x: 0, y: 0, width: content.width, height: content.height, scale: 1 },
      });
      const screenshotPath = resolve(options.screenshot);
      await mkdir(dirname(screenshotPath), { recursive: true });
      await writeFile(screenshotPath, Buffer.from(capture.data, 'base64'));
      report.screenshot = screenshotPath;
    }

    if (options.json) {
      const reportPath = resolve(options.json);
      await mkdir(dirname(reportPath), { recursive: true });
      await writeFile(reportPath, `${JSON.stringify(report, null, 2)}\n`);
      console.error(`Report: ${reportPath}`);
    }

    console.log(JSON.stringify(report, null, 2));

    for (const result of page.results ?? []) {
      if (result.error) {
        console.error(`run ${result.run}: ${result.error}`);
      } else {
        console.error(
          `run ${result.run}: ${result.fps.toFixed(1)} FPS, frame p50/p95 ` +
            `${result.frameP50Ms.toFixed(1)}/${result.frameP95Ms.toFixed(1)} ms, CPU p50/p95 ` +
            `${result.cpuP50Ms.toFixed(1)}/${result.cpuP95Ms.toFixed(1)} ms, ` +
            `${result.drawCalls} draw call(s), ${result.culled} culled`,
        );
      }
    }
  } finally {
    client?.close();
    child.kill();

    for (let attempt = 0; attempt < 10; attempt += 1) {
      await sleep(200);

      try {
        await rm(profile, { recursive: true, force: true });
        break;
      } catch {
        // The browser still holds a profile file; retry briefly.
      }
    }
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
