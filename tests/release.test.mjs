import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { parse } from 'yaml';
import { release, checkState } from '../.github/release/registries.mjs';

const current = '0.1.0-alpha.2';
const next = '0.1.0-alpha.3';
const tags = ['alpha', 'latest'];

function registry(version) {
  return {
    name: '@dogitect/astro-hermit',
    versions: { [version]: {} },
    'dist-tags': { alpha: version, latest: version },
  };
}

test('tag, version and starter pin must agree on a supported release', () => {
  for (const [v, expected] of [
    [next, tags],
    ['0.1.0-beta.1', ['beta', 'latest']],
    ['1.0.0-rc.1', ['rc', 'latest']],
    ['1.0.0', ['latest']],
  ])
    assert.deepEqual(release(v, v, 'v' + v), expected);
  for (const v of ['01.2.3', '1.2', '0.1.0-alpha.03', '0.1.0-rc', '1.2.3/other', '1.2.3+build'])
    assert.throws(() => release(v, v, 'v' + v));
  assert.throws(() => release(next, '^' + next, 'v' + next), /Starter/);
  assert.throws(() => release(next, next, 'v' + current), /Tag/);
});

test('the historical npm staging placeholder is never considered a release', () => {
  const npm = registry(current);
  const github = registry(current);
  npm.versions['0.0.0-stage'] = {};
  checkState(current, tags, [npm, github]);
  checkState(next, tags, [npm, github]);
  assert.throws(() => release('0.0.0-stage', '0.0.0-stage', 'v0.0.0-stage'));
  npm['dist-tags'].latest = '0.0.0-stage';
  assert.throws(() => checkState(next, tags, [npm, github]));
  assert.throws(() => checkState(next, tags, [github, registry('1.0.0-stage')]));
});

test('a partial publication can resume without rolling back a newer release', () => {
  for (const left of [current, next]) {
    for (const right of [current, next]) checkState(next, tags, [registry(left), registry(right)]);
  }
  checkState('0.1.0', ['latest'], [registry(next), registry(next)]);
  for (const newer of ['0.1.0-alpha.10', '0.1.0-beta.1', '0.1.0', '0.10.0-alpha.1']) {
    assert.throws(() => checkState(next, tags, [registry(newer), registry(current)]), /newer/);
    assert.throws(() => checkState(next, tags, [registry(current), registry(newer)]), /newer/);
  }
  const different = registry(current);
  different['dist-tags'].beta = current;
  assert.throws(() => checkState(next, tags, [registry(current), different]), /Unrelated/);
});

test('manual checks have no publishing rights and all delivery stages depend on the checks', () => {
  const workflow = parse(readFileSync('.github/workflows/release.yml', 'utf8'));
  const { check, publish, starter, release, pages } = workflow.jobs;
  assert.deepEqual(workflow.permissions, {});
  assert.deepEqual(check.permissions, { contents: 'read', packages: 'read' });
  assert.equal(check.steps[0].with['fetch-depth'], 0);
  assert.equal(publish.needs, 'check');
  assert.match(publish.if, /github.event_name == 'push'/);
  assert.match(publish.if, /github.ref_type == 'tag'/);
  assert.equal(publish.environment, 'npm-publish');
  assert.equal(publish.permissions['id-token'], 'write');
  assert.equal(publish.permissions.packages, 'write');
  assert.equal(starter.needs, 'publish');
  assert.deepEqual(starter.permissions, {});
  assert.ok(release.needs.includes('starter'));
  assert.ok(pages.needs.includes('release'));
  assert.equal(pages.uses, './.github/workflows/pages.yml');
  assert.ok(!JSON.stringify(workflow).includes('secrets.NPM_TOKEN'));
});
