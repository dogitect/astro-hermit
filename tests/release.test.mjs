import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { parse } from 'yaml';
import { release, checkState } from '../.github/release/registries.mjs';
import { renderNotes } from '../.github/release/notes.mjs';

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
  const notes = check.steps.find((step) => step.run?.includes('node .github/release/notes.mjs'));
  assert.equal(notes.if, "github.event_name == 'push'");
  const archive = check.steps.find((step) => step.uses?.startsWith('actions/upload-artifact@'));
  assert.ok(archive.with.path.includes('release-notes.md'));
  const download = release.steps.find((step) =>
    step.uses?.startsWith('actions/download-artifact@'),
  );
  assert.equal(download.with.name, '${{ needs.check.outputs.artifact }}');
  const publishRelease = release.steps.find((step) => step.run?.includes('gh release create')).run;
  assert.match(publishRelease, /--verify-tag .*--notes-file/);
  assert.doesNotMatch(publishRelease, /--generate-notes/);
});

const inputs = {
  tag: 'v' + next,
  previous: 'v' + current,
  digest: '1'.repeat(64),
  commits: ['a'.repeat(40), 'b'.repeat(40)],
  body: "You can keep existing links.\n\n## What's Changed\n\n- Keep the section on reload by @jay in HEAD",
};

test('a direct change without a PR links the signed commit and keeps release evidence', async () => {
  const notes = await renderNotes(inputs);
  assert.ok(notes.startsWith("You can keep existing links.\n\n## What's Changed\n\n"));
  assert.ok(
    notes.includes(
      `[aaaaaaa](https://github.com/dogitect/astro-hermit/commit/${inputs.commits[0]})`,
    ),
  );
  assert.ok(notes.includes(`/compare/${inputs.previous}...${inputs.tag}`));
  assert.ok(notes.includes(inputs.digest));
  assert.ok(notes.endsWith('### Contributors\n\n@jay'));
  assert.doesNotMatch(notes, /New Features|New Contributors| in HEAD/);
  const preview = await renderNotes({ ...inputs, preview: true, digest: undefined });
  assert.equal(preview, notes.replace(/Archive SHA-256 .*\n\n/, ''));
});

test('check numbered references, expand short IDs and credit a first contribution once', async () => {
  const body = `You can print your handbook.

## New Features

- Export a PDF by @sam in #12

## What's Changed

- Restore page numbers by @jay in bbbbbbb
- Keep table headings by @Sam in HEAD

## New Contributors

- @sam`;
  const checked = [];
  const notes = await renderNotes({ ...inputs, body }, (number) => checked.push(number));
  assert.deepEqual(checked, ['12']);
  assert.ok(notes.includes('## New Features\n\n- Export a PDF by @sam in #12'));
  assert.ok(
    notes.includes(
      `[bbbbbbb](https://github.com/dogitect/astro-hermit/commit/${inputs.commits[1]})`,
    ),
  );
  assert.ok(notes.includes('## New Contributors\n\n- @sam made their first contribution in #12'));
  assert.ok(notes.endsWith('### Contributors\n\n@sam, @jay'));
  await assert.rejects(
    renderNotes({ ...inputs, body }, () => {
      throw Error('Unknown number');
    }),
    /Unknown number/,
  );
});

test('incomplete, ambiguous or unrelated notes cannot reach publication', async () => {
  for (const body of [
    '',
    "## What's Changed\n- Add a link by @jay in HEAD",
    "One change.\n## What's Changed",
    inputs.body.replace("## What's Changed", '## New Features'),
    inputs.body.replace("## What's Changed", "## New Features\n## What's Changed"),
    inputs.body.replace(' in HEAD', ''),
    inputs.body.replace('HEAD', 'ccccccc'),
    inputs.body + '\n## New Contributors\n- @uncredited',
    inputs.body + '\n### Contributors\n@jay',
    inputs.body + '\n## New Features\n- Reorder by @jay in HEAD',
    inputs.body + '\n- Keep the section on reload by @jay in HEAD',
  ])
    await assert.rejects(renderNotes({ ...inputs, body }), { name: 'AssertionError' });
  await assert.rejects(renderNotes({ ...inputs, digest: '' }));
  await assert.rejects(
    renderNotes({
      ...inputs,
      body: inputs.body.replace('HEAD', 'aaaaaaa'),
      commits: [...inputs.commits, 'aaaaaaa' + 'c'.repeat(33)],
    }),
    /unique commit/,
  );
});
