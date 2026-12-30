import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { parse } from 'yaml';

test('pull requests exercise the reader and the package with read-only access', () => {
  const workflow = parse(readFileSync('.github/workflows/pull-request.yml', 'utf8'));
  assert.deepEqual(workflow.on, { pull_request: { branches: ['main'] } });
  assert.deepEqual(workflow.permissions, { contents: 'read' });
  assert.deepEqual(Object.keys(workflow.jobs), ['check']);
  const { check } = workflow.jobs;
  assert.equal(check.permissions, undefined);
  assert.equal(check.environment, undefined);
  assert.ok(check['timeout-minutes'] > 0);
  const checkout = check.steps.find((step) => step.uses?.startsWith('actions/checkout@'));
  assert.equal(checkout.with['persist-credentials'], false);
  assert.equal(checkout.with['fetch-depth'], 0);
  for (const step of check.steps) {
    if (step.uses) assert.match(step.uses, /@[a-f0-9]{40}$/);
  }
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
