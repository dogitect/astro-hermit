import { execFileSync } from 'node:child_process';
import { z } from 'zod';

/** @param {string} file @param {string} [cwd] */
export function gitDate(file, cwd = process.cwd()) {
  /** @param {string[]} args */
  const git = (args) =>
    execFileSync('git', args, {
      cwd,
      timeout: 3000,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    }).trim();
  try {
    if (git(['rev-parse', '--is-shallow-repository']) !== 'false') return;
    if (git(['status', '--porcelain', '--', file])) return;
    const value = git(['log', '-1', '--follow', '--format=%cs', '--', file]);
    return z.iso.date().safeParse(value).data;
  } catch {
    // Archives and non-Git projects have no reliable modification date.
    return undefined;
  }
}

const counts = z.object({
  stargazers_count: z.int().nonnegative(),
  forks_count: z.int().nonnegative(),
});
const release = z.object({ tag_name: z.string().min(1) });

/** @param {string} path */
async function github(path) {
  try {
    const response = await fetch('https://api.github.com/repos/' + path, {
      headers: { Accept: 'application/vnd.github+json' },
      signal: AbortSignal.timeout(3000),
      redirect: 'error',
    });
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
    version: release.safeParse(latest).data?.tag_name,
  };
}
