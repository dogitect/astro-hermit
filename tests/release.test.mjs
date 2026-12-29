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
  assert.deepEqual(check.permissions, { contents: 'read', issues: 'read', packages: 'read' });
  for (const job of [publish, starter, release, pages])
    assert.equal(job.permissions.issues, undefined);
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
  assert.equal(notes.env.GH_TOKEN, '${{ secrets.GITHUB_TOKEN }}');
  assert.equal(check.outputs.notesDigest, '${{ steps.notes.outputs.digest }}');
  const archive = check.steps.find((step) => step.uses?.startsWith('actions/upload-artifact@'));
  assert.ok(archive.with.path.includes('release-notes.md'));
  const download = release.steps.find((step) =>
    step.uses?.startsWith('actions/download-artifact@'),
  );
  assert.equal(download.with.name, '${{ needs.check.outputs.artifact }}');
  const publishRelease = release.steps.find((step) => step.run?.includes('gh release create')).run;
  assert.match(publishRelease, /--verify-tag .*--notes-file/);
  assert.doesNotMatch(publishRelease, /--generate-notes/);
  assert.ok(publishRelease.includes('$SHA256  $RUNNER_TEMP/hermit.tgz'));
  assert.ok(publishRelease.includes('$NOTES_SHA256  $notes'));
});

const inputs = {
  tag: 'v' + next,
  previous: 'v' + current,
  body: "You can keep existing links.\n\n## What's Changed\n\n- Keep the section on reload by @jay in #12",
};

const issue = (id) => ({
  number: Number(id),
  html_url: `https://github.com/dogitect/astro-hermit/issues/${id}`,
});

test('the first credit is a native mention for GitHub’s Contributors panel', async () => {
  const notes = await renderNotes(inputs, issue);
  assert.equal(
    notes,
    `You can keep existing links.

## What's Changed

- Keep the section on reload by @jay in #12`,
  );
});

test('an inline scoped package name can appear without creating a mention', async () => {
  const body = inputs.body.replace('You can', 'With `@dogitect/astro-hermit` you can');
  const notes = await renderNotes({ ...inputs, body }, issue);
  assert.ok(notes.startsWith('With `@dogitect/astro-hermit` you can'));
});

test('mention each contributor once across sections and link repeat credits to their profile', async () => {
  const body = `You can print your handbook.

## New Features

- Export a PDF by @sam in #12

## What's Changed

- Restore page numbers by @jay in #13
- Keep table headings by @Sam in #13

## New Contributors

- @sam`;
  const checked = [];
  const notes = await renderNotes({ ...inputs, body }, (number) => {
    checked.push(number);
    return issue(number);
  });
  assert.deepEqual(checked, ['12', '13']);
  assert.match(notes, /- Export a PDF by @sam in #12/);
  assert.match(notes, /- Restore page numbers by @jay in #13/);
  assert.ok(notes.includes('- Keep table headings by [**@sam**](https://github.com/sam) in #13'));
  assert.doesNotMatch(notes, /^#+ Contributors$/m);
  assert.ok(
    notes.endsWith(
      '## New Contributors\n\n- [**@sam**](https://github.com/sam) made their first contribution in #12',
    ),
  );
});

test('a PR, another repository, an unexpected number or a failed lookup blocks publication', async () => {
  await assert.rejects(
    renderNotes(inputs, () => ({ ...issue(12), pull_request: {} })),
    /pull request/,
  );
  await assert.rejects(
    renderNotes(inputs, () => ({
      ...issue(12),
      html_url: 'https://github.com/example/other/issues/12',
    })),
  );
  await assert.rejects(renderNotes(inputs, () => issue(13)));
  await assert.rejects(
    renderNotes(inputs, () => {
      throw Error('Issue not found');
    }),
    /Issue not found/,
  );
});

test('reject legacy references, extra links and malformed sections', async () => {
  for (const body of [
    '',
    "## What's Changed\n- Add a link by @jay in #12",
    "One change.\n## What's Changed",
    inputs.body.replace("## What's Changed", '## New Features'),
    inputs.body.replace("## What's Changed", "## New Features\n## What's Changed"),
    inputs.body.replace(' in #12', ''),
    ...['HEAD', 'ae6f367', '#0', '#001', '#-2', 'example/repo#12'].map((ref) =>
      inputs.body.replace('#12', ref),
    ),
    inputs.body.replace('Keep', '[Keep](https://example.org)'),
    inputs.body.replace('You', 'Archive SHA-256 abc. You'),
    inputs.body + '\n## New Contributors\n- @uncredited',
    inputs.body + '\n### Contributors\n@jay',
    inputs.body + '\n## New Features\n- Reorder by @jay in #12',
    inputs.body + '\n- Keep the section on reload by @jay in #12',
  ])
    await assert.rejects(renderNotes({ ...inputs, body }, issue), { name: 'AssertionError' });
});
