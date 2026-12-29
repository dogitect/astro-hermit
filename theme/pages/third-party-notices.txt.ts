import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import notices from '../THIRD_PARTY_NOTICES.md?raw';
import icons from '../icons/LICENSE?raw';

declare const __HERMIT_MODULE_URL__: string;

export function GET() {
  const require = createRequire(__HERMIT_MODULE_URL__);
  const fonts = ['@fontsource-variable/inter', '@fontsource/ibm-plex-mono'].map((name) =>
    readFileSync(require.resolve(name + '/LICENSE'), 'utf8'),
  );
  const rendering = ['shiki', 'mermaid', 'katex'].map((name) => {
    const dir = resolve(dirname(require.resolve(name)), '..');
    const licence = readFileSync(resolve(dir, 'LICENSE'), 'utf8');
    const extra =
      name === 'mermaid' ? readFileSync(resolve(dir, 'THIRD_PARTY_NOTICES'), 'utf8') : '';
    return [name, licence, extra].join('\n');
  });
  const emoji = require.resolve('gemoji');
  const emojiLicence = readFileSync(resolve(dirname(emoji), 'license'), 'utf8');
  return new Response(
    [notices, icons, ...fonts, ...rendering, 'gemoji', emojiLicence].join('\n\n'),
    {
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    },
  );
}
