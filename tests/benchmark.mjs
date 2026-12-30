import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { arch, platform } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, preview } from 'astro';
import { chromium } from 'playwright-core';
import { prepareIndex, search } from '../theme/lib/search.ts';

const base = '/handbook/';
const round = (value) => Number(value.toFixed(3));

function article(n) {
  return [
    '---\ntitle: Field guide ' + n + '\n---',
    'Use this guide when a scheduled import stops before the final record.',
    '## Diagnose the failure',
    'Read the diagnostic report for batch' + n + ' and check the last successful step.',
    '## Restore the import',
    'Keep a copy of the original file. Correct the record, run the import and compare the totals.',
    '[Return to the handbook](/)',
  ].join('\n\n');
}

async function measureBuild(root) {
  const trace = join(root, 'git-events.jsonl');
  const start = performance.now();
  execFileSync(process.execPath, [fileURLToPath(import.meta.url), '--build'], {
    cwd: root,
    timeout: 600000,
    stdio: ['ignore', 'inherit', 'inherit'],
    env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1', GIT_TRACE2_EVENT: trace },
  });
  const buildSeconds = round((performance.now() - start) / 1000);
  const peakMiB = round(Number(await readFile(join(root, 'rss'), 'utf8')) / 1024);
  const events = (await readFile(trace, 'utf8'))
    .trim()
    .split('\n')
    .map((line) => JSON.parse(line));
  const lookups = events.filter(
    (e) => e.event === 'start' && e.argv.includes('log') && e.argv.includes('--follow'),
  );
  return { buildSeconds, peakMiB, gitDateQueries: lookups.length };
}

async function measureSearch(root, count) {
  const bytes = await readFile(join(root, 'dist/search.json'));
  const rows = JSON.parse(bytes.toString());
  assert.equal(rows.filter((row) => !row.section).length, count);
  assert.equal(rows.length, 3 * count);
  const start = performance.now();
  const index = prepareIndex(rows);
  const prepareMs = round(performance.now() - start);
  function time(query, expected) {
    const samples = [];
    for (let i = 0; i < 110; i++) {
      const before = performance.now();
      const results = search(index, query);
      const elapsed = performance.now() - before;
      assert.equal(results.length, expected, query);
      if (i >= 10) samples.push(elapsed);
    }
    samples.sort((a, b) => a - b);
    return { p50Ms: round(samples[49]), p95Ms: round(samples[94]) };
  }
  return {
    indexBytes: bytes.length,
    prepareMs,
    allArticles: time('diagnostic', count),
    oneArticle: time('batch' + count, 1),
    noMatch: time('absentword', 0),
  };
}

async function firstPage(root, count) {
  const server = await preview({
    root,
    configFile: false,
    base,
    logLevel: 'silent',
    server: { host: '127.0.0.1', port: 0 },
  });
  let context;
  try {
    context = await chromium.launchPersistentContext(join(root, 'profile'), {
      channel: 'chrome',
      headless: true,
      viewport: { width: 1440, height: 960 },
      reducedMotion: 'reduce',
    });
    const page = context.pages()[0];
    const address = 'http://127.0.0.1:' + server.port + base;
    const response = await page.goto(address);
    assert.equal(response.status(), 200);
    await page.locator('.search-trigger:enabled').waitFor();
    assert.equal(await page.locator('.nav-group a').count(), count);
    const initial = await page.evaluate(async () => {
      await document.fonts.ready;
      const entries = [
        ...performance.getEntriesByType('navigation'),
        ...performance.getEntriesByType('resource'),
      ];
      return {
        requests: entries.length,
        transferredBytes: entries.reduce((sum, e) => sum + e.transferSize, 0),
        searchLoaded: entries.some((e) => e.name.endsWith('/search.json')),
      };
    });
    assert.equal(initial.searchLoaded, false);
    await page.locator('.search-trigger').click();
    await page.getByRole('combobox').fill('batch' + count);
    const match = page.getByRole('option');
    await match.waitFor();
    assert.equal(
      await match.getAttribute('href'),
      base + 'guide-' + count + '/#diagnose-the-failure',
    );
    return { chrome: context.browser().version(), ...initial };
  } finally {
    try {
      await context?.close();
    } finally {
      await server.stop();
    }
  }
}

async function benchmark(count) {
  const root = await mkdtemp(resolve('.astro/benchmark-'));
  try {
    for (const file of ['astro.config.mjs', 'package.json', 'src', 'tsconfig.json'])
      await cp(file, join(root, file), { recursive: true });
    await mkdir(join(root, 'docs'));
    await writeFile(join(root, '_config.yaml'), 'base: ' + base + '\n');
    for (let i = 1; i <= count; i++)
      await writeFile(join(root, 'docs', i === 1 ? 'index.md' : 'guide-' + i + '.md'), article(i));
    const buildMetrics = await measureBuild(root);
    const queries = await measureSearch(root, count);
    const initial = await firstPage(root, count);
    console.log(JSON.stringify({ articles: count, ...buildMetrics, queries, initial }));
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

// A separate process gives each build its own RSS high-water mark.
if (process.argv[2] === '--build') {
  await build({ force: true, logLevel: 'error' });
  await writeFile('rss', String(process.resourceUsage().maxRSS), { flag: 'wx' });
} else {
  const shallow = execFileSync('git', ['rev-parse', '--is-shallow-repository'], {
    encoding: 'utf8',
    timeout: 3000,
  });
  assert.equal(shallow.trim(), 'false', 'Use a full Git checkout to measure date queries');
  await mkdir('.astro', { recursive: true });
  console.log(JSON.stringify({ node: process.version, system: platform(), arch: arch() }));
  for (const count of [100, 500, 1000]) await benchmark(count);
}
