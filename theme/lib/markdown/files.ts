import { readFileSync, realpathSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { isAbsolute, relative, resolve, sep } from 'node:path';
import { parse } from 'csv-parse/sync';
import { entryId, routeFor } from '../paths.mjs';
import { el, type ReaderOptions } from './tree.ts';

function inside(root: string, target: string) {
  const path = relative(root, target);
  return !isAbsolute(path) && path !== '..' && !path.startsWith('..' + sep);
}

// Only material already intended for publication may be embedded in a fence or table.
export function readExample(publicDir: URL | undefined, src: string) {
  if (
    !publicDir ||
    !/^\/examples\/(?:[\w-]+\/)*[\w-]+\.(?:csv|[cm]?[tj]s|txt|html|css|json|py|ya?ml|sh|md)$/.test(
      src,
    )
  )
    throw new Error('Choose a text file under /examples/.');
  const base = realpathSync(fileURLToPath(publicDir));
  const target = realpathSync(resolve(base, src.slice(1)));
  if (!inside(resolve(base, 'examples'), target))
    throw new Error('The example must stay in public/examples/.');
  const info = statSync(target);
  if (!info.isFile() || info.size > 65536)
    throw new Error('Use a text file no larger than 64 KiB.');
  return readFileSync(target, 'utf8').replace(/\r\n?/g, '\n').replace(/\n$/, '');
}

export function csvTable(publicDir: URL | undefined, src: string) {
  try {
    if (!src.endsWith('.csv')) throw new Error('Choose a CSV file.');
    const rows: string[][] = parse(readExample(publicDir, src), {
      bom: true,
      skip_empty_lines: true,
      trim: true,
    });
    if (!rows.length || rows.length > 501 || rows[0].length > 30)
      throw new Error('Table size out of bounds.');
    const row = (cells: string[], head = false) =>
      el(
        'tr',
        {},
        cells.map((v) => el(head ? 'th' : 'td', {}, [v])),
      );
    return el('table', {}, [
      el('thead', {}, [row(rows[0], true)]),
      el(
        'tbody',
        {},
        rows.slice(1).map((r) => row(r)),
      ),
    ]);
  } catch {
    return el('p', { className: ['content-error'] }, [
      'Table unavailable. Check the CSV path, column count and file size.',
    ]);
  }
}

export function localImage(url: string, source: string | undefined) {
  let path: string;
  try {
    path = decodeURIComponent(url.split(/[?#]/, 1)[0]);
  } catch {
    return false;
  }
  if (
    !path ||
    /[:\\\x00-\x1f]/.test(path) ||
    path.startsWith('//') ||
    !/\.(png|jpe?g|webp|avif|svg|gif)$/i.test(path)
  )
    return false;
  if (path.startsWith('/')) return !path.split('/').includes('..');
  if (!source) return !path.split('/').includes('..');
  const target = resolve(source, '..', path);
  const docs = source.lastIndexOf(sep + 'docs' + sep);
  const base = docs === -1 ? resolve(source, '..') : source.slice(0, docs + 5);
  try {
    return inside(realpathSync(base), realpathSync(target)) && statSync(target).isFile();
  } catch {
    return false;
  }
}

// Only ambiguous, already-prefixed paths need a lookup. Prefer a published site destination.
export function sitePath(path: string, { publicDir, docsDir, articles, redirects }: ReaderOptions) {
  let name: string;
  try {
    name = decodeURIComponent(path.slice(1));
  } catch {
    return false;
  }
  if (
    isAbsolute(name) ||
    /[\\\x00-\x1f]/.test(name) ||
    name.split('/').some((part) => part === '..' || part === '.')
  )
    return false;
  if (
    publicDir &&
    !name.endsWith('/') &&
    statSync(resolve(fileURLToPath(publicDir), name), { throwIfNoEntry: false })?.isFile()
  )
    return true;
  const slug = name.replace(/\/$/, '');
  if (!entryId.test(slug)) return false;
  if (redirects?.includes('/' + slug + '/')) return true;
  if (articles) return articles.some((file) => routeFor(file.slice(0, -3)) === slug);
  return (
    !!docsDir &&
    [slug, slug + '/index'].some(
      (id) =>
        routeFor(id) === slug &&
        statSync(new URL(id + '.md', docsDir), { throwIfNoEntry: false })?.isFile(),
    )
  );
}
