import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { test } from 'node:test';

const sha = 'a'.repeat(40);
const object = 'b'.repeat(40);
const other = 'c'.repeat(40);
const tag = 'v1.2.3-beta.4';
const repo = { full_name: 'dogitect/astro-hermit' };
const pr = {
  number: 42,
  merged: true,
  base: { repo, ref: 'main' },
  head: { repo, sha },
  merge_commit_sha: sha,
};
const expectedPush = ['push', '--no-follow-tags', 'origin', object + ':refs/tags/' + tag];

function guards(t) {
  const root = mkdtempSync(join(tmpdir(), 'hermit-guards-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  symlinkSync(resolve('.github'), join(root, '.github'));
  mkdirSync(join(root, 'theme'));
  mkdirSync(join(root, 'starter'));
  writeFileSync(join(root, 'theme/package.json'), JSON.stringify({ version: tag.slice(1) }));
  const fingerprint = readFileSync('.github/release/verify-tag.sh', 'utf8').match(
    /^fingerprint=([A-F0-9]{40})$/m,
  )[1];

  // Only these real tools and the four stubs are reachable on the child process's PATH.
  for (const name of ['bash', 'jq', 'grep', 'mktemp', 'rm']) {
    const path = execFileSync('/bin/bash', ['-c', 'type -P "$1"', 'find', name], {
      encoding: 'utf8',
      env: { PATH: process.env.PATH },
    });
    symlinkSync(path.trim(), join(root, name));
  }
  function stub(name, source) {
    writeFileSync(join(root, name), '#!/bin/bash\nset -eu\n' + source, { mode: 0o700 });
  }
  stub('gpg', '[[ "$*" == "--batch --import" ]] && read -r key');
  stub('node', '[[ "$*" == ".github/release/notes.mjs --check" && "$FAIL" != notes ]]');
  stub(
    'git',
    `case "$*" in
    "remote get-url --push --all origin") echo "$ORIGIN" ;;
    "branch --show-current") echo main ;;
    "status --porcelain") [[ "$FAIL" != status ]] ;;
    "rev-parse origin/main"|"rev-parse HEAD") echo "$SHA" ;;
    "rev-parse --verify refs/tags/$TAG"|"rev-parse refs/tags/$TAG") echo "$OBJECT" ;;
    "cat-file -t $OBJECT") echo tag ;;
    "check-ref-format refs/tags/$TAG"|"merge-base --is-ancestor $SHA origin/main") ;;
    "cat-file tag $OBJECT")
      printf 'object %s\\ntype commit\\ntag %s\\n\\n%s\\n-----BEGIN PGP SIGNATURE-----\\nfixture\\n' "$SHA" "$TAG" "$MESSAGE"
      [[ "$FAIL" != body ]] ;;
    for-each-ref*) echo "$OBJECT $TAG commit $SHA" ;;
    "verify-tag --raw $OBJECT"|"verify-commit --raw $SHA")
      if [[ "$FAIL" == "$1" ]]; then PIN=wrong; fi
      echo "[GNUPG:] VALIDSIG $PIN 0" >&2 ;;
    push*) printf '%s\\0' "$@" >> pushes ;;
    *) exit 90 ;;
  esac`,
  );
  stub(
    'gh',
    `[[ "$1 $2 $3" == "api --hostname github.com" ]]
  repo=repos/dogitect/astro-hermit
  case "$4" in
    --paginate) [[ "$5" == users/dogitect/gpg_keys ]]; echo fixture ;;
    "$repo/pulls/42") echo "$PR" ;;
    "$repo/git/matching-refs/tags/$TAG") echo "$REFS"; [[ "$FAIL" != refs ]] ;;
    "$repo/git/ref/heads/main") jq -r "$6" <<< "$BRANCH"; [[ "$FAIL" != main ]] ;;
    "$repo/git/ref/tags/$TAG") jq -r "$6" <<< "$REMOTE"; [[ "$FAIL" != remote ]] ;;
    "$repo/git/tags/$OBJECT") jq -r "$6" <<< "$TARGET" ;;
    *) exit 91 ;;
  esac`,
  );

  return ({ pin = tag.slice(1), pull = pr, historical = false, ...overrides } = {}) => {
    const manifest = { dependencies: { '@dogitect/astro-hermit': pin } };
    writeFileSync(join(root, 'starter/package.json'), JSON.stringify(manifest));
    const pushes = join(root, 'pushes');
    writeFileSync(pushes, '');
    const args = historical
      ? ['.github/release/verify-tag.sh', tag, sha, '--historical']
      : ['.github/release/push-tag.sh', tag, sha];
    const result = spawnSync('/bin/bash', args, {
      cwd: root,
      encoding: 'utf8',
      timeout: 10000,
      env: {
        PATH: root,
        HOME: root,
        TMPDIR: root,
        PIN: fingerprint,
        ORIGIN: 'git@github.com:dogitect/astro-hermit.git',
        SHA: sha,
        OBJECT: object,
        TAG: tag,
        PR: JSON.stringify(pull),
        MESSAGE: 'Publish ' + tag + ' from PR #42',
        REFS: '[]',
        BRANCH: JSON.stringify({ object: { sha } }),
        REMOTE: JSON.stringify({ ref: 'refs/tags/' + tag, object: { type: 'tag', sha: object } }),
        TARGET: JSON.stringify({ sha: object, tag, object: { type: 'commit', sha } }),
        FAIL: '',
        ...overrides,
      },
    });
    assert.ifError(result.error);
    assert.equal(result.signal, null);
    return { ...result, push: readFileSync(pushes, 'utf8').split('\0').slice(0, -1) };
  };
}

test('push only the verified object to its explicit tag, then verify the remote', (t) => {
  const run = guards(t);
  const result = run({ REFS: JSON.stringify([{ ref: 'refs/tags/' + tag + '0' }]) });
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(result.push, expectedPush);
  for (const change of [
    { REMOTE: JSON.stringify({ ref: 'refs/tags/' + tag, object: { type: 'tag', sha: other } }) },
    { TARGET: JSON.stringify({ sha: object, tag, object: { type: 'commit', sha: other } }) },
    { FAIL: 'remote' },
  ]) {
    const failed = run(change);
    assert.notEqual(failed.status, 0, JSON.stringify(change));
    assert.deepEqual(failed.push, expectedPush);
  }
});

test('block unverified revisions, conflicting tags and failed queries before pushing', (t) => {
  const run = guards(t);
  for (const change of [
    { ORIGIN: 'git@github.com:example/other.git' },
    { pull: { ...pr, merged: false } },
    { pull: { ...pr, number: 43 } },
    { pull: { ...pr, base: { repo, ref: 'dev' } } },
    { pull: { ...pr, head: { repo, sha: other } } },
    { pull: { ...pr, merge_commit_sha: other } },
    { MESSAGE: 'Publish ' + tag + '\nfrom PR #42' },
    { MESSAGE: 'Publish ' + tag + ' from PR #42\nExtra text' },
    { MESSAGE: 'Publish v1.2.3 from PR #42' },
    { MESSAGE: 'Rehearse ' + tag },
    { pin: '1.2.3' },
    { BRANCH: JSON.stringify({ object: { sha: other } }) },
    { REFS: JSON.stringify([{ ref: 'refs/tags/' + tag }]) },
    ...['status', 'body', 'verify-tag', 'verify-commit', 'notes', 'refs', 'main'].map((FAIL) => ({
      FAIL,
    })),
  ]) {
    const result = run(change);
    assert.deepEqual(result.push, [], JSON.stringify(change));
    assert.notEqual(result.status, 0, JSON.stringify(change));
  }
});

test('historical verification still checks signatures and never prints a pushable ID', (t) => {
  const run = guards(t);
  const result = run({ historical: true, pull: null });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout, '');
  assert.deepEqual(result.push, []);
  assert.notEqual(run({ historical: true, FAIL: 'verify-commit' }).status, 0);
});
