import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { parse } from 'yaml';
import {
  release,
  checkState,
  checkPublished,
  parseVersion,
} from '../.github/release/registries.mjs';
import { renderNotes } from '../.github/release/notes.mjs';

const current = '0.1.0-alpha.2';
const next = '0.1.0-alpha.3';
const invalidVersions = [
  'v1.2.3',
  '01.2.3',
  '1.2',
  '0.1.0-alpha.03',
  '0.1.0-beta.01',
  '0.1.0-rc',
  '1.0.0-rc.1',
  '1.2.3/other',
  '1.2.3+build',
  '1.2.3-alpha.9007199254740992',
];

function registry(version) {
  return {
    name: '@dogitect/astro-hermit',
    versions: { [version]: {} },
    'dist-tags': { alpha: version, latest: version },
  };
}

test('the version parser accepts unprefixed strings and identifies the channel', () => {
  assert.equal(parseVersion(next).channel, 'alpha');
  assert.equal(parseVersion('1.0.0-beta.12').channel, 'beta');
  assert.equal(parseVersion('1.0.0').channel, undefined);
  assert.throws(() => parseVersion([next]));
});

test('tag, version and starter pin must agree on a supported release', () => {
  for (const [v, expected] of [
    [next, ['alpha', 'latest']],
    ['0.1.0-beta.1', ['beta', 'latest']],
    ['1.0.0', ['latest']],
  ])
    assert.deepEqual(release(v, v, 'v' + v, [registry(current), registry(current)]), expected);
  for (const v of invalidVersions)
    assert.throws(() => release(v, v, 'v' + v, [registry(current), registry(current)]));
  assert.throws(() => release(next, '^' + next, 'v' + next), /Starter/);
  assert.throws(() => release(next, next, 'v' + current), /Tag/);
});

test('the historical npm staging placeholder is never considered a release', () => {
  const npm = registry(current);
  const github = registry(current);
  npm.versions['0.0.0-stage'] = {};
  checkState(current, [npm, github]);
  checkState(next, [npm, github]);
  assert.throws(() => checkState(next, [npm, { ...github, versions: npm.versions }]));
  assert.throws(() => release('0.0.0-stage', '0.0.0-stage', 'v0.0.0-stage', [npm, github]));
  npm['dist-tags'].latest = '0.0.0-stage';
  assert.throws(() => checkState(next, [npm, github]));
  assert.throws(() => checkState(next, [github, registry('1.0.0-stage')]));
});

test('a partial publication can resume without rolling back a newer release', () => {
  for (const left of [current, next]) {
    for (const right of [current, next]) checkState(next, [registry(left), registry(right)]);
  }
  checkState('0.1.0', [registry(next), registry(next)]);
  for (const newer of ['0.1.0-alpha.10', '0.1.0-beta.1', '0.1.0', '0.10.0-alpha.1']) {
    assert.throws(() => checkState(next, [registry(newer), registry(current)]), /newer/);
    assert.throws(() => checkState(next, [registry(current), registry(newer)]), /newer/);
  }
  const different = registry(current);
  different['dist-tags'].beta = current;
  assert.throws(() => checkState(next, [registry(current), different]), /Unrelated/);
});

test('Stable keeps both pre-release tags, including on a partial retry', () => {
  const beta = registry('0.1.0-beta.1');
  beta['dist-tags'].alpha = next;
  beta['dist-tags'].beta = '0.1.0-beta.1';
  const stable = structuredClone(beta);
  stable.versions['0.1.0'] = {};
  stable['dist-tags'].latest = '0.1.0';
  for (const left of [beta, stable]) {
    for (const right of [beta, stable]) {
      assert.deepEqual(checkState('0.1.0', [left, right]), ['latest']);
    }
  }
  assert.deepEqual(checkState('0.1.1', [stable, stable]), ['latest']);
  checkPublished('0.1.0', stable);
  assert.throws(() => checkPublished('0.1.0-beta.1', stable), /newer/);
  assert.throws(() => checkPublished('0.1.1', stable), /unavailable/);
});

test('after Stable, pre-releases leave the default and other channel untouched', () => {
  for (const channel of ['alpha', 'beta']) {
    const version = '0.2.0-' + channel + '.1';
    const stable = registry('0.1.0');
    stable['dist-tags'].alpha = current;
    stable['dist-tags'].beta = '0.1.0-beta.1';
    const partial = structuredClone(stable);
    partial.versions[version] = {};
    assert.throws(() => checkPublished(version, partial), /Unexpected npm tag/);
    partial['dist-tags'][channel] = version;
    checkPublished(version, partial);
    for (const left of [stable, partial]) {
      for (const right of [stable, partial]) {
        assert.deepEqual(release(version, version, 'v' + version, [left, right]), [channel]);
      }
    }
    assert.throws(() => checkState(version, [stable, registry(current)]), /policies differ/);
    partial['dist-tags'].latest = version;
    assert.throws(() => checkState(version, [partial, partial]), /newest stable/);
    assert.throws(() => checkPublished(version, partial), /newest stable/);
  }
});

test('downstream checks require both tags before Stable and the newest stable default afterwards', () => {
  const state = registry(next);
  checkPublished(next, state);
  state.versions[current] = {};
  state['dist-tags'].latest = current;
  assert.throws(() => checkPublished(next, state), /Unexpected npm tag/);
  state.versions['0.0.1'] = {};
  state.versions['0.0.2'] = {};
  state['dist-tags'].latest = '0.0.1';
  assert.throws(() => checkPublished(next, state), /newest stable/);
  state['dist-tags'].latest = '0.0.2';
  checkPublished(next, state);
  state.versions['0.0.0-stage'] = {};
  checkPublished(next, state);
  state['dist-tags'].latest = '0.0.0-stage';
  assert.throws(() => checkPublished(next, state));
});

test('manual checks have no publishing rights and all delivery stages depend on the checks', () => {
  const workflow = parse(readFileSync('.github/workflows/release.yml', 'utf8'));
  const { check, publish, starter, release, pages } = workflow.jobs;
  assert.deepEqual(workflow.permissions, {});
  assert.deepEqual(workflow.on.push, { tags: ['v*.*.*'] });
  assert.match(check.if, /github.event.created && !github.event.deleted/);
  assert.match(
    check.if,
    /github.event_name == 'workflow_dispatch' && github.ref == 'refs\/heads\/main'/,
  );
  assert.deepEqual(check.permissions, {
    contents: 'read',
    issues: 'read',
    'pull-requests': 'read',
    packages: 'read',
  });
  const signature = check.steps.find((step) => step.id === 'signature');
  assert.equal(signature.env.GH_TOKEN, '${{ secrets.GITHUB_TOKEN }}');
  assert.match(signature.run, /verify-tag\.sh "\$GITHUB_REF_NAME" "\$GITHUB_SHA"\)/);
  assert.match(signature.run, /else[\s\S]*--historical/);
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
  assert.doesNotMatch(publishRelease, /--generate-notes|GITHUB_API_URL/);
  assert.match(publishRelease, /gh api --paginate/);
  assert.match(publishRelease, /--prerelease --latest=false/);
  assert.match(publishRelease, /gh release list .*isLatest/);
  assert.ok(publishRelease.includes('$SHA256  $RUNNER_TEMP/hermit.tgz'));
  assert.ok(publishRelease.includes('$NOTES_SHA256  $notes'));
});

test('Pages needs an approved main dispatch or a verified release tag', () => {
  const workflow = parse(readFileSync('.github/workflows/pages.yml', 'utf8'));
  const { build, deploy } = workflow.jobs;
  const confirm = workflow.on.workflow_dispatch.inputs.confirm;
  assert.equal(confirm.type, 'boolean');
  assert.equal(confirm.required, true);
  assert.equal(confirm.default, false);
  assert.match(
    build.if,
    /github.event_name == 'workflow_dispatch' && github.ref == 'refs\/heads\/main' && inputs.confirm/,
  );
  assert.match(
    build.if,
    /github.event_name == 'push' && github.ref_type == 'tag' && inputs.tag-object != ''/,
  );
  assert.equal(deploy.needs, 'build');
  assert.equal(deploy.environment.name, 'github-pages');
  const { check, publish, release } = parse(
    readFileSync('.github/workflows/release.yml', 'utf8'),
  ).jobs;
  for (const job of [check, publish, release, build, deploy]) {
    const guard = job.steps.find((step) =>
      step.run?.includes('bash .github/release/check-remote.sh'),
    );
    assert.equal(guard.env.GH_TOKEN, '${{ secrets.GITHUB_TOKEN }}');
    assert.ok(guard.env.TAG_OBJECT);
  }
  for (const job of [release, deploy]) {
    const script = job.steps.find((step) =>
      step.run?.includes('bash .github/release/check-remote.sh'),
    ).run;
    assert.match(script, /node \.github\/release\/registries\.mjs --verify-published/);
    assert.doesNotMatch(script, /"dist-tags"\.latest/);
  }
  const guard = deploy.steps.findIndex((step) => step.run?.includes('git/ref/heads/main'));
  assert.ok(guard >= 0 && guard < deploy.steps.findIndex((step) => step.id === 'deployment'));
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

test('both release note tags must be canonical and distinct', async () => {
  for (const tag of [current, ...invalidVersions.map((version) => 'v' + version)]) {
    await assert.rejects(renderNotes({ ...inputs, tag }, issue));
    await assert.rejects(renderNotes({ ...inputs, previous: tag }, issue));
  }
  await assert.rejects(renderNotes({ ...inputs, previous: inputs.tag }, issue));
  for (const tag of ['v0.1.0-beta.1', 'v0.1.0'])
    assert.equal(await renderNotes({ ...inputs, tag }, issue), inputs.body);
});

test('a feature can stand alone or credit a new contributor', async () => {
  const body = 'You can print your handbook.\n\n## New Features\n\n- Export a PDF by @sam in #12';
  assert.equal(await renderNotes({ ...inputs, body }, issue), body);
  const notes = await renderNotes(
    { ...inputs, body: body + '\n## New Contributors\n- @Sam' },
    issue,
  );
  assert.equal(
    notes,
    body + '\n\n## New Contributors\n\n- @sam made their first contribution in #12',
  );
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

test('use native mentions for repeat credits and cite the first issue for newcomers', async () => {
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
  assert.match(notes, /- Keep table headings by @sam in #13/);
  assert.doesNotMatch(notes, /^#+ Contributors$|https?:\/\//m);
  assert.ok(notes.endsWith('## New Contributors\n\n- @sam made their first contribution in #12'));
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
    'One change.',
    'One change.\n## New Features',
    'One change.\n## New Contributors\n- @jay',
    "## What's Changed\n- Add a link by @jay in #12",
    "One change.\n## What's Changed",
    inputs.body.replace("## What's Changed", "## New Features\n## What's Changed"),
    inputs.body.replace('Keep the section on reload', ' '),
    inputs.body.replace(' in #12', ''),
    ...['HEAD', 'ae6f367', '#0', '#001', '#-2', 'example/repo#12'].map((ref) =>
      inputs.body.replace('#12', ref),
    ),
    inputs.body.replace('Keep', '[Keep](https://example.org)'),
    inputs.body.replace('@jay', '[**@jay**](https://github.com/jay)'),
    inputs.body.replace('You', 'Archive SHA-256 abc. You'),
    inputs.body + '\n## New Contributors',
    inputs.body + '\n## New Contributors\n- @jay\n- @Jay',
    inputs.body + '\n## New Contributors\n- @uncredited',
    inputs.body + "\n## What's Changed\n- Keep headings by @jay in #12",
    inputs.body + '\n### Contributors\n@jay',
    inputs.body + '\n## New Features\n- Reorder by @jay in #12',
    inputs.body + '\n- Keep the section on reload by @jay in #12',
  ])
    await assert.rejects(renderNotes({ ...inputs, body }, issue), { name: 'AssertionError' });
});
