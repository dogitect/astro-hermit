import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const repo = 'dogitect/astro-hermit';
const features = '## New Features';
const changes = "## What's Changed";
const newcomers = '## New Contributors';
const sections = [features, changes, newcomers];

function readIssue(number) {
  const data = execFileSync(
    'gh',
    [
      'api',
      '--hostname',
      'github.com',
      `repos/${repo}/issues/${number}`,
      '--jq',
      '{number,html_url,pull_request}',
    ],
    { encoding: 'utf8', timeout: 20000 },
  );
  return JSON.parse(data);
}

function profile(handle) {
  return `[**${handle}**](https://github.com/${handle.slice(1)})`;
}

function checkProse(text) {
  assert.doesNotMatch(
    text.replace(/`@[\w.-]+\/[\w.-]+`/g, ''),
    /https?:\/\/|www\.|\]\s*\(|<a\s|@\w|#\d+|archive sha-?256|full changelog/i,
    'Keep release prose free of links, extra references and archive metadata',
  );
}

export async function renderNotes({ body, tag, previous }, lookup = readIssue) {
  const version = /^v\d+\.\d+\.\d+(?:-(?:alpha|beta|rc)\.\d+)?$/;
  assert.match(previous, version);
  assert.match(tag, version);
  assert.notEqual(previous, tag, 'Expected a new release tag');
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
  checkProse(summary);
  const notes = [summary];
  const verified = new Set();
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
      notes.push(`- ${profile(name)} made their first contribution in ${contributors.get(name)}`);
      continue;
    }
    const entry = /^- (.+) by (@[a-z\d](?:[a-z\d-]{0,37}[a-z\d])?) in #(\d+)$/i.exec(line);
    assert.ok(entry, 'Use "- Description by @user in #number" with an existing issue');
    const [, description, handle, number] = entry;
    checkProse(description);
    assert.match(number, /^[1-9]\d*$/, 'Expected a positive issue number');
    const name = handle.toLowerCase();
    if (!verified.has(number)) {
      const issue = await lookup(number);
      // GitHub's issues endpoint also returns pull requests.
      assert.ok(!issue.pull_request, `#${number} is a pull request`);
      assert.equal(String(issue.number), number);
      assert.equal(issue.html_url, `https://github.com/${repo}/issues/${number}`);
      verified.add(number);
    }
    // GitHub builds its Contributors panel from native mentions. One per person is enough.
    const firstCredit = !contributors.has(name);
    if (firstCredit) contributors.set(name, `#${number}`);
    notes.push(`- ${description} by ${firstCredit ? name : profile(name)} in #${number}`);
  }
  assert.ok(notes.includes(changes), `Missing ${changes}`);
  assert.ok(notes.at(-1), `Empty section: ${section}`);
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
  const body = git('show', '-s', '--format=%b', head);
  process.stdout.write(await renderNotes({ body, tag, previous }));
}
