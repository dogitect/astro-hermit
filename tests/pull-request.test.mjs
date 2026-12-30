import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { parse } from 'yaml';

test('pull requests exercise the reader and the package with read-only access', () => {
  const workflow = parse(readFileSync('.github/workflows/pull-request.yml', 'utf8'));
  assert.deepEqual(workflow.on, { pull_request: { branches: ['main'] } });
  assert.deepEqual(workflow.permissions, { contents: 'read' });
  assert.deepEqual(Object.keys(workflow.jobs), ['check', 'compatibility']);
  const { check, compatibility } = workflow.jobs;
  for (const job of [check, compatibility]) {
    assert.equal(job.permissions, undefined);
    assert.equal(job.environment, undefined);
    assert.ok(job['timeout-minutes'] > 0);
    const checkout = job.steps.find((step) => step.uses?.startsWith('actions/checkout@'));
    assert.equal(checkout.with['persist-credentials'], false);
    if (job === check) assert.equal(checkout.with['fetch-depth'], 0);
    for (const step of job.steps) {
      if (step.uses) assert.match(step.uses, /@[a-f0-9]{40}$/);
    }
  }
  const minimum = JSON.parse(readFileSync('theme/package.json', 'utf8')).engines.node.slice(2);
  assert.deepEqual(compatibility.strategy.matrix.include, [
    { os: 'ubuntu-latest', node: minimum },
    { os: 'windows-latest', node: '24.24.0' },
    { os: 'macos-latest', node: '26.15.1' },
  ]);
  const smoke = compatibility.steps.at(-1).run;
  for (const command of [
    'bun install --frozen-lockfile',
    'npm pack ./theme',
    'bun run check',
    'bun run build',
    'test -s dist/index.html',
    'test -s dist/search.json',
  ])
    assert.ok(smoke.includes(command), command);
  const commands = check.steps.flatMap((step) => step.run?.trim().split('\n') ?? []);
  for (const command of [
    'bun install --frozen-lockfile',
    'bun run check',
    'bun run tsc --noEmit',
    'bun run test',
    'bun run build',
    'bun run test:browser',
    'npm pack ./theme --dry-run',
    'node tests/starter-browser.mjs',
    'node tests/upgrade.mjs',
  ])
    assert.ok(commands.includes(command), command);
  assert.ok(commands.indexOf('bun run check') < commands.indexOf('bun run tsc --noEmit'));
  assert.doesNotMatch(
    JSON.stringify(workflow),
    /secrets\.|id-token|npm publish|deploy-pages|gh release/,
  );
});
