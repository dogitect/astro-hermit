import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';

const name = '@dogitect/astro-hermit';
const npm = 'https://registry.npmjs.org';
const github = 'https://npm.pkg.github.com';
const registries = [npm, github];

export function parseVersion(version) {
  assert.equal(typeof version, 'string');
  const parts = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-(alpha|beta)\.(0|[1-9]\d*))?$/.exec(
    version,
  );
  assert.ok(parts, 'Expected x.y.z, x.y.z-alpha.n or x.y.z-beta.n');
  const [, major, minor, patch, channel, number] = parts;
  const rank = [
    major,
    minor,
    patch,
    ['alpha', 'beta', undefined].indexOf(channel),
    number ?? 0,
  ].map(Number);
  assert.ok(rank.every(Number.isSafeInteger));
  return { rank, channel };
}

export function release(version, starter, tag, states) {
  assert.equal(starter, version, 'Starter must pin the exact theme version');
  assert.equal(tag, 'v' + version, 'Tag must match theme/package.json');
  return checkState(version, states);
}

function compare(left, right) {
  const index = left.findIndex((n, i) => n !== right[i]);
  return index === -1 ? 0 : left[index] - right[index];
}

function registryTags(version, state, registry) {
  const { rank, channel } = parseVersion(version);
  assert.equal(state.name, name);
  const latest = state['dist-tags']?.latest;
  assert.ok(
    latest && Object.hasOwn(state.versions, latest),
    'No latest version in registry metadata',
  );
  let stable;
  for (const existing of Object.keys(state.versions)) {
    // npm retained this untagged placeholder when it first staged the package.
    if (
      registry === npm &&
      existing === '0.0.0-stage' &&
      !Object.values(state['dist-tags']).includes(existing)
    )
      continue;
    const other = parseVersion(existing);
    assert.ok(compare(other.rank, rank) <= 0, 'A newer version already exists: ' + existing);
    if (!other.channel && (!stable || compare(other.rank, stable.rank) > 0))
      stable = { version: existing, rank: other.rank };
  }
  if (!channel) return ['latest'];
  if (!stable) return [channel, 'latest'];
  // A missing or moved stable default must never opt a pre-release back into latest.
  assert.equal(latest, stable.version, 'Expected latest to point to the newest stable version');
  return [channel];
}

export function checkState(version, states) {
  assert.equal(states.length, registries.length);
  const tags = registryTags(version, states[0], npm);
  assert.deepEqual(
    registryTags(version, states[1], github),
    tags,
    'Registry channel policies differ',
  );
  const untouched = states.map((state) => {
    const keep = { ...state['dist-tags'] };
    for (const tag of tags) delete keep[tag];
    return keep;
  });
  assert.deepEqual(untouched[0], untouched[1], 'Unrelated registry tags differ');
  return tags;
}

// Release and Pages jobs have public npm access only. Recheck the exact channel on retries.
export function checkPublished(version, state) {
  const tags = registryTags(version, state, npm);
  assert.ok(Object.hasOwn(state.versions, version), 'Version is unavailable');
  for (const tag of tags)
    assert.equal(state['dist-tags'][tag], version, 'Unexpected npm tag: ' + tag);
}

function headers(registry) {
  return registry === github ? { Authorization: 'Bearer ' + process.env.GITHUB_TOKEN } : {};
}

async function metadata(registry) {
  const res = await fetch(registry + '/@dogitect%2fastro-hermit', {
    headers: headers(registry),
    signal: AbortSignal.timeout(30000),
    redirect: 'error',
  });
  // Both packages already exist. An inaccessible registry is not an empty package.
  assert.ok(res.ok, registry + ' metadata returned ' + res.status);
  return res.json();
}

async function verify(registry, pkg, bytes) {
  const url = new URL(pkg.dist.tarball);
  assert.equal(url.origin, registry);
  const res = await fetch(url, { headers: headers(registry), signal: AbortSignal.timeout(30000) });
  if (res.status === 404) return false;
  assert.ok(res.ok, registry + ' archive returned ' + res.status);
  assert.ok(
    bytes.equals(Buffer.from(await res.arrayBuffer())),
    registry + ' archive differs from the tested archive',
  );
  return true;
}

// A successful npm PUT can precede public metadata and tarball availability by several minutes.
async function readBack(registry, version, bytes, tags = []) {
  const deadline = Date.now() + 12 * 60_000;
  let delay = 2000;
  do {
    const state = await metadata(registry);
    const pkg = state.versions[version];
    if (
      pkg &&
      tags.every((tag) => state['dist-tags'][tag] === version) &&
      (await verify(registry, pkg, bytes))
    )
      return state;
    await wait(delay);
    delay = Math.min(30000, delay * 2);
  } while (Date.now() < deadline);
  throw new Error(registry + ' has not served the expected release yet. Re-run the failed job.');
}

function change(registry, ...args) {
  const {
    RUNNER_TEMP,
    ACTIONS_ID_TOKEN_REQUEST_TOKEN,
    ACTIONS_ID_TOKEN_REQUEST_URL,
    GITHUB_TOKEN,
    ...env
  } = process.env;
  env.NPM_CONFIG_USERCONFIG = join(RUNNER_TEMP, 'publisher.npmrc');
  if (registry === npm) {
    Object.assign(env, { ACTIONS_ID_TOKEN_REQUEST_TOKEN, ACTIONS_ID_TOKEN_REQUEST_URL });
    writeFileSync(env.NPM_CONFIG_USERCONFIG, '');
  } else {
    env.NODE_AUTH_TOKEN = GITHUB_TOKEN;
    writeFileSync(
      env.NPM_CONFIG_USERCONFIG,
      '//npm.pkg.github.com/:_authToken=${NODE_AUTH_TOKEN}\n',
    );
  }
  execFileSync('npm', [...args, '--registry=' + registry, '--fetch-retries=0'], {
    cwd: RUNNER_TEMP,
    env,
    stdio: 'inherit',
  });
}

async function publish() {
  const { GITHUB_EVENT_NAME, GITHUB_REF, GITHUB_REF_NAME, RUNNER_TEMP, SHA256, GITHUB_TOKEN } =
    process.env;
  assert.equal(GITHUB_EVENT_NAME, 'push');
  assert.equal(GITHUB_REF, 'refs/tags/' + GITHUB_REF_NAME);
  assert.ok(
    GITHUB_TOKEN &&
      process.env.ACTIONS_ID_TOKEN_REQUEST_URL &&
      process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN,
  );
  const archive = join(RUNNER_TEMP, 'hermit.tgz');
  const bytes = readFileSync(archive);
  assert.equal(createHash('sha256').update(bytes).digest('hex'), SHA256);
  const manifest = execFileSync('tar', ['-xOf', archive, 'package/package.json']);
  assert.ok(manifest.equals(readFileSync('theme/package.json')));
  const { version, name: packageName } = JSON.parse(manifest);
  assert.equal(packageName, name);
  const starter = JSON.parse(readFileSync('starter/package.json'));
  const before = await Promise.all(registries.map(metadata));
  const tags = release(version, starter.dependencies[name], GITHUB_REF_NAME, before);
  // Check any immutable version on both sides before doing a single write.
  for (const [i, registry] of registries.entries()) {
    if (before[i].versions[version]) await readBack(registry, version, bytes);
  }
  for (const [i, registry] of registries.entries()) {
    if (before[i].versions[version]) continue;
    change(
      registry,
      'publish',
      archive,
      '--access=public',
      '--ignore-scripts',
      '--tag=' + tags[0],
      ...(registry === npm ? ['--provenance'] : []),
    );
    await readBack(registry, version, bytes);
  }
  const current = await Promise.all(registries.map(metadata));
  assert.deepEqual(checkState(version, current), tags);
  for (const [i, registry] of registries.entries()) {
    for (const tag of tags) {
      if (current[i]['dist-tags'][tag] !== version)
        change(registry, 'dist-tag', 'add', name + '@' + version, tag);
    }
  }
  const after = await Promise.all(registries.map((r) => readBack(r, version, bytes, tags)));
  assert.deepEqual(checkState(version, after), tags);
  for (const [i, state] of after.entries()) {
    const expected = { ...before[i]['dist-tags'] };
    for (const tag of tags) expected[tag] = version;
    assert.deepEqual(state['dist-tags'], expected);
  }
  console.log('Verified both registries', version, SHA256, after[0]['dist-tags']);
}

if (import.meta.main) {
  if (process.argv[2] === '--verify-published') {
    const { version } = JSON.parse(readFileSync('theme/package.json'));
    assert.equal(process.env.GITHUB_REF_NAME, 'v' + version);
    checkPublished(version, await metadata(npm));
  } else if (process.argv[2] === '--check') {
    const { version } = JSON.parse(readFileSync('theme/package.json'));
    const starter = JSON.parse(readFileSync('starter/package.json'));
    const states = await Promise.all(registries.map(metadata));
    const tags = release(
      version,
      starter.dependencies[name],
      process.env.GITHUB_EVENT_NAME === 'push' ? process.env.GITHUB_REF_NAME : 'v' + version,
      states,
    );
    // A dispatch can exercise authenticated GitHub downloads without any write permission.
    if (process.env.GITHUB_EVENT_NAME === 'workflow_dispatch') {
      const latest = states[0]['dist-tags'].latest;
      assert.deepEqual(states[0]['dist-tags'], states[1]['dist-tags']);
      const url = new URL(states[0].versions[latest].dist.tarball);
      assert.equal(url.origin, npm);
      const response = await fetch(url, { signal: AbortSignal.timeout(30000) });
      assert.ok(response.ok);
      const bytes = Buffer.from(await response.arrayBuffer());
      assert.ok(await verify(github, states[1].versions[latest], bytes));
      console.log(
        'Both registries serve the same latest archive',
        latest,
        createHash('sha256').update(bytes).digest('hex'),
      );
    }
    console.log('Release preflight passed', version, tags);
  } else {
    assert.equal(process.argv.length, 2);
    await publish();
  }
}
