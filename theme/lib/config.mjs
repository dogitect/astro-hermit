import { readFileSync, statSync } from 'node:fs';
import { parseDocument } from 'yaml';
import { z } from 'zod';
import { presets } from './palette.mjs';

const text = z.string().trim().min(1);
const asset = text.refine(
  (value) =>
    value === 'layers' ||
    (/^\/(?:[\p{L}\p{N}_.-]+\/)*[\p{L}\p{N}_.-]+$/u.test(value) &&
      !value.split('/').some((part) => part === '..' || part === '.')),
  'Use layers or a site-root file path, for example /images/mark.svg.',
);
const route = z
  .string()
  .regex(/^\/(?:[\p{L}\p{N}_-]+\/)*$/u, 'Use / or a path such as /handbook/.');
const group = z.strictObject({
  label: text,
  collapsed: z.boolean().default(false),
  items: z
    .array(
      text.regex(
        /^[\p{L}\p{N}_-]+(?:\/[\p{L}\p{N}_-]+)*\.md$/u,
        'Use a Markdown path relative to docs/, such as guides/setup.md.',
      ),
    )
    .min(1),
});
const web = z.url({ protocol: /^https?$/ }).refine((url) => {
  const parsed = URL.parse(url);
  return parsed && !parsed.username && !parsed.password;
}, 'Use an HTTP or HTTPS address without credentials.');

export const licence = z.strictObject({ label: text, url: web.optional() });

const font = z.strictObject({
  text: z.enum(['Inter', 'system', 'serif']).default('Inter'),
  code: z.enum(['IBM Plex Mono', 'system']).default('IBM Plex Mono'),
});
const theme = z.strictObject({
  logo: asset.optional(),
  favicon: asset.optional(),
  language: text
    .refine((v) => {
      try {
        return Intl.getCanonicalLocales(v).length === 1;
      } catch {
        return false;
      }
    }, 'Use a valid language tag such as en-GB.')
    .default('en-GB'),
  font: font.prefault({}),
  accent: text
    .refine(
      (v) => Object.hasOwn(presets, v) || /^#[\da-f]{6}$/i.test(v),
      'Expected blue, evergreen, crimson or a six-digit hex colour.',
    )
    .default('blue'),
});

export const schema = z
  .strictObject({
    site_name: text.default('Documentation'),
    site_description: text.optional(),
    site_author: text.optional(),
    site_url: web
      .refine((v) => {
        const url = URL.parse(v);
        return url && url.pathname === '/' && !url.search && !url.hash;
      }, 'Use the origin alone, for example https://example.org. Put the project path in base.')
      .optional(),
    base: route.default('/'),
    copyright: text.optional(),
    licence: licence.optional(),
    last_updated: z.boolean().default(true),
    theme: theme.prefault({}),
    nav: z.array(group).min(1).optional(),
    search: z.boolean().default(true),
    check_links: z.boolean().optional(),
    repo_url: z
      .string()
      .regex(
        /^https:\/\/github\.com\/[\w-]+\/[\w.-]+$/,
        'Expected https://github.com/owner/repository.',
      )
      .refine(
        (url) => !['.', '..'].includes(url.split('/').at(-1) ?? ''),
        'Invalid repository name.',
      )
      .optional(),
    glossary: z.record(z.string().regex(/^[a-zA-Z][a-zA-Z0-9-]{0,39}$/), text).optional(),
    redirects: z.record(route, route).optional(),
  })
  .superRefine((site, ctx) => {
    const seen = new Set();
    site.nav?.forEach(({ items }, i) =>
      items.forEach((file, j) => {
        if (seen.has(file))
          ctx.addIssue({
            code: 'custom',
            path: ['nav', i, 'items', j],
            message: 'Duplicate navigation entry: ' + file,
          });
        seen.add(file);
      }),
    );
    if (site.nav && !seen.has('index.md'))
      ctx.addIssue({
        code: 'custom',
        path: ['nav'],
        message: 'Include index.md once for the home page.',
      });
    for (const [from, to] of Object.entries(site.redirects ?? {})) {
      if (from === '/' || Object.hasOwn(site.redirects ?? {}, to))
        ctx.addIssue({
          code: 'custom',
          path: ['redirects', from],
          message: 'Keep / for the home page and redirect straight to the final article.',
        });
    }
  });

/** @param {unknown} options */
export function parseConfig(options) {
  const result = schema.safeParse(options);
  if (!result.success) {
    const details = result.error.issues.flatMap((issue) => {
      const path = issue.path.join('.');
      if (issue.code === 'unrecognized_keys')
        return issue.keys.map((key) => (path ? path + '.' : '') + key + ': unknown field');
      return [(path || 'document') + ': ' + issue.message];
    });
    throw new Error('_config.yaml: ' + details.join('\n'));
  }
  return result.data;
}

/** @param {string} source */
export function parseYaml(source) {
  const doc = parseDocument(source, { uniqueKeys: true });
  const failure = doc.errors[0] ?? doc.warnings[0];
  if (failure) throw new Error('_config.yaml: ' + failure.message);
  try {
    return parseConfig(doc.contents === null ? {} : doc.toJS({ maxAliasCount: 0 }));
  } catch (error) {
    if (error instanceof ReferenceError)
      throw new Error('_config.yaml: Use explicit values instead of YAML aliases.', {
        cause: error,
      });
    throw error;
  }
}

/** @param {URL} file */
export function readSite(file) {
  return parseYaml(readFileSync(file, 'utf8'));
}

/** @param {ReturnType<typeof parseConfig>} site @param {URL} publicDir */
export function checkAssets(site, publicDir) {
  for (const key of /** @type {const} */ (['logo', 'favicon'])) {
    const file = site.theme[key];
    if (
      file &&
      file !== 'layers' &&
      !statSync(new URL('.' + file, publicDir), { throwIfNoEntry: false })?.isFile()
    ) {
      throw new Error(
        '_config.yaml: theme.' + key + ': missing file ' + file + ' in Astro’s publicDir.',
      );
    }
  }
}
