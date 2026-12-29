/** @param {string} base @param {string} href */
export function withBase(base, href) {
  if (!href.startsWith('/') || href.startsWith('//') || base === '/') return href;
  const prefix = base.replace(/\/$/, '');
  const path = href.split(/[?#]/, 1)[0];
  if (path === prefix || path.startsWith(prefix + '/')) return href;
  return prefix + href;
}

export const entryId = /^[\p{L}\p{N}_-]+(?:\/[\p{L}\p{N}_-]+)*$/u;

/** @param {string} id The Markdown path without its file extension. */
export function routeFor(id) {
  if (!entryId.test(id)) throw new Error('Invalid docs collection ID: ' + id);
  return id === 'index' ? '' : id.replace(/\/index$/, '');
}
