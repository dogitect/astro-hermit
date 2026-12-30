import { execFileSync } from 'node:child_process';
import { z } from 'zod';

/** @param {string[]} args @param {string} cwd */
function git(args, cwd) {
  return execFileSync('git', ['--literal-pathspecs', ...args], {
    cwd,
    timeout: 3000,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
}

/**
 * One snapshot per static build. Porcelain paths are relative to the repository
 * root, which can sit above the site's working directory.
 * @param {string[]} files
 * @param {string} [cwd]
 * @param {typeof git} [run]
 */
export function gitDates(files, cwd = process.cwd(), run = git) {
  /** @type {Map<string, string>} */
  const dates = new Map();
  if (!files.length) return dates;
  const paths = new Set(files);
  /** @type {Set<string>} */
  const dirty = new Set();
  try {
    const [shallow, prefix] = run(
      ['rev-parse', '--is-shallow-repository', '--show-prefix'],
      cwd,
    ).split('\n');
    if (shallow !== 'false' || prefix === undefined) return dates;
    // Limit the pathspec to the relevant top-level directories even for large handbooks.
    const roots = new Set(files.map((file) => file.split('/')[0]));
    const status = run(
      ['status', '--porcelain=v1', '-z', '--no-renames', '--untracked-files=all', '--', ...roots],
      cwd,
    );
    for (const record of status.split('\0')) {
      const path = record.slice(3);
      if (path.startsWith(prefix)) dirty.add(path.slice(prefix.length));
    }
  } catch {
    // Archives and non-Git projects have no reliable modification dates.
    return dates;
  }
  for (const file of paths) {
    if (dirty.has(file)) continue;
    try {
      const value = run(['log', '-1', '--follow', '--format=%cs', '--', file], cwd);
      const date = z.iso.date().safeParse(value.trim()).data;
      if (date) dates.set(file, date);
    } catch {
      // A failed history lookup only invalidates this article.
      continue;
    }
  }
  return dates;
}

/** @param {string} file @param {string} [cwd] */
export function gitDate(file, cwd = process.cwd()) {
  return gitDates([file], cwd).get(file);
}

const counts = z.object({
  stargazers_count: z.int().nonnegative(),
  forks_count: z.int().nonnegative(),
});
const notFound = Symbol('not found');
const release = z.object({
  tag_name: z.string().min(1),
  prerelease: z.literal(false).optional(),
  draft: z.literal(false).optional(),
});

/** @param {string} path */
async function github(path) {
  try {
    const response = await fetch('https://api.github.com/repos/' + path, {
      headers: { Accept: 'application/vnd.github+json' },
      signal: AbortSignal.timeout(3000),
      redirect: 'error',
    });
    if (response.status === 404) return notFound;
    if (!response.ok) return undefined;
    /** @type {unknown} */
    const data = await response.json();
    return data;
  } catch {
    // The repository link works even when the public API is offline.
    return undefined;
  }
}

/** @param {string} url */
export async function repositoryInfo(url) {
  const name = new URL(url).pathname.slice(1);
  const [repo, latest] = await Promise.all([github(name), github(name + '/releases/latest')]);
  const values = counts.safeParse(repo).data;
  return {
    name,
    url,
    stars: values?.stargazers_count,
    forks: values?.forks_count,
    // A public repository without a stable release is different from a failed request.
    version: values && latest === notFound ? null : release.safeParse(latest).data?.tag_name,
  };
}
