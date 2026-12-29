import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const repo = 'https://github.com/dogitect/astro-hermit';
const features = '## New Features';
const changes = "## What's Changed";
const newcomers = '## New Contributors';
const sections = [features, changes, newcomers];

// The public issue endpoint also resolves pull requests. Never create a tracking issue.
async function checkNumber(number) {
  const response = await fetch(
    `https://api.github.com/repos/dogitect/astro-hermit/issues/${number}`,
    {
      redirect: 'error',
      signal: AbortSignal.timeout(15000),
    },
  );
  assert.ok(response.ok, `Cannot verify #${number} (HTTP ${response.status})`);
  assert.equal(String((await response.json()).number), number);
}

export async function renderNotes(
  { body, commits, tag, previous, digest, preview = false },
  verifyNumber = checkNumber,
) {
  const version = /^v\d+\.\d+\.\d+(?:-(?:alpha|beta|rc)\.\d+)?$/;
  assert.match(previous, version);
  assert.match(tag, version);
  assert.notEqual(previous, tag, 'Expected a new release tag');
  if (!preview) assert.match(digest, /^[0-9a-f]{64}$/);
  const lines = body
    .trim()
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const summary = lines.shift();
  assert.ok(
    summary && !/^[#*-]/.test(summary),
    'Start the release commit body with a short summary',
  );
  const notes = [summary];
  const contributors = new Map();
  const seen = new Set();
  let section;
  for (const line of lines) {
    if (sections.includes(line)) {
      assert.ok(
        sections.indexOf(line) > sections.indexOf(section),
        'Duplicate or out-of-order section',
      );
      assert.ok(notes.at(-1), `Empty section: ${section}`);
      section = line;
      notes.push('', section, '');
      continue;
    }
    assert.ok(section, 'Expected a release heading after the summary');
    const key = line.toLowerCase();
    assert.ok(!seen.has(key), 'Duplicate release entry');
    seen.add(key);
    if (section === newcomers) {
      const name = /^- (@\S+)$/.exec(line)?.[1]?.toLowerCase();
      assert.ok(contributors.has(name), 'Each new contributor must have a credited change');
      notes.push(`- ${name} made their first contribution in ${contributors.get(name)}`);
      continue;
    }
    const entry =
      /^- (.+) by (@[a-z\d](?:[a-z\d-]{0,37}[a-z\d])?) in (HEAD|[a-f0-9]{7,40}|#[1-9]\d*)$/i.exec(
        line,
      );
    assert.ok(entry, 'Use "- Description by @user in HEAD", a commit ID or an existing #number');
    const [, description, handle, ref] = entry;
    const name = handle.toLowerCase();
    let link = ref;
    if (ref.startsWith('#')) {
      await verifyNumber(ref.slice(1));
    } else {
      const matches =
        ref.toUpperCase() === 'HEAD'
          ? commits.slice(0, 1)
          : commits.filter((sha) => sha.startsWith(ref.toLowerCase()));
      assert.equal(matches.length, 1, `Expected a unique commit in this release: ${ref}`);
      const [sha] = matches;
      link = `[${sha.slice(0, 7)}](${repo}/commit/${sha})`;
    }
    if (!contributors.has(name)) contributors.set(name, link);
    notes.push(`- ${description} by ${name} in ${link}`);
  }
  assert.ok(notes.includes(changes), `Missing ${changes}`);
  assert.ok(notes.at(-1), `Empty section: ${section}`);
  notes.push(
    '',
    `[npm](https://www.npmjs.com/package/@dogitect/astro-hermit/v/${tag.slice(1)}) · [GitHub Packages](${repo}/pkgs/npm/astro-hermit) · [Full Changelog](${repo}/compare/${previous}...${tag})`,
  );
  if (!preview) notes.push('', `Archive SHA-256 \`${digest}\``);
  notes.push('', '### Contributors', '', [...contributors.keys()].join(', '));
  return notes.join('\n');
}

if (import.meta.main) {
  const preview = process.argv[2] === '--check';
  const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
  const head = git('rev-parse', 'HEAD');
  const tag = 'v' + JSON.parse(readFileSync('theme/package.json')).version;
  if (!preview) {
    assert.equal(head, process.env.GITHUB_SHA);
    assert.equal(tag, process.env.GITHUB_REF_NAME);
  }
  const previous = git('describe', '--abbrev=0', '--match', 'v*.*.*', head + '^');
  const commits = git('rev-list', previous + '..' + head).split('\n');
  assert.equal(commits[0], head);
  const body = git('show', '-s', '--format=%b', head);
  process.stdout.write(
    await renderNotes({ body, commits, tag, previous, digest: process.env.SHA256, preview }),
  );
}
