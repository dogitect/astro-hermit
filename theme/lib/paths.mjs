/**
 * @param {string} base
 * @param {string} href
 * @param {(path: string) => boolean} [sitePath]
 */
export function withBase(base, href, sitePath) {
  if (!href.startsWith('/') || href.startsWith('//') || base === '/') return href;
  const prefix = base.replace(/\/$/, '');
  const path = href.split(/[?#]/, 1)[0];
  if ((path === prefix || path.startsWith(prefix + '/')) && !sitePath?.(path)) return href;
  return prefix + href;
}

/** @param {boolean} redirectPage */
export function reservedRoutes(redirectPage) {
  const routes = new Map([['404', 'the 404 page']]);
  if (redirectPage) routes.set('3xx', 'the redirect page');
  return routes;
}

export const entryId = /^[\p{L}\p{N}_-]+(?:\/[\p{L}\p{N}_-]+)*$/u;

/** @param {string} id The Markdown path without its file extension. */
export function routeFor(id) {
  if (!entryId.test(id)) throw new Error('Invalid docs collection ID: ' + id);
  return id === 'index' ? '' : id.replace(/\/index$/, '');
}
