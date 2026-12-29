import { fromHtml } from 'hast-util-from-html';
import type { Element } from 'hast';
import { el } from './tree.ts';

// Keep both renderers on the build side. MathML exposes the expression to assistive
// technology and leaves font selection and zoom to the reader's browser.
export async function equation(source: string, display: boolean) {
  const tag = display ? 'div' : 'span';
  try {
    if (source.length > 8192 || /\\(?:href|url|includegraphics|html\w+)\b/i.test(source))
      throw new Error('Unsupported expression.');
    const { renderToString } = await import('katex');
    const html = renderToString(source, {
      displayMode: display,
      output: 'mathml',
      strict: 'error',
      trust: false,
      throwOnError: true,
      maxExpand: 500,
      maxSize: 20,
    });
    const body = fromHtml(html, { fragment: true }).children.filter((n) => n.type === 'element');
    return el(
      tag,
      {
        className: [display ? 'math-block' : 'math-inline'],
        ...(display
          ? {
              role: 'region',
              ariaLabel: 'Equation',
              tabIndex: 0,
            }
          : {}),
      },
      body,
    );
  } catch {
    return el(tag, { className: ['content-error'] }, [
      'Cannot typeset this expression. ',
      el('code', {}, [source]),
    ]);
  }
}

const interactive =
  /(?:^\s*---|%%\s*\{|^\s*(?:click|link|links|callback)\s+|(?:javascript|data|https?|mailto):|<\s*\/?\s*(?:a|script|style|image|foreignObject|iframe)\b|@import|url\s*\()/im;
const unsafe =
  /<(?:a|script|foreignObject|image|iframe|animate|set)\b|\s(?:on\w+|(?:xlink:)?href)\s*=|@import|url\((?!#)/i;

async function renderImage(source: string, theme: 'neutral' | 'dark', label: string) {
  const { default: mermaid } = await import('mermaid');
  const { svg } = await mermaid.render('hermit', source, {
    config: {
      theme,
      securityLevel: 'stricter',
      deterministic: true,
      linkSchemes: [],
      limits: {
        maxEdges: 500,
        maxNodes: 500,
        maxDepth: 30,
        maxSourceLength: 20000,
        maxOutputLength: 1000000,
      },
    },
  });
  // Inline SVG would put author-defined elements and IDs in the page's DOM.
  if (unsafe.test(svg)) throw new Error('Use a static diagram.');
  const bounds = /viewBox="[-\d.]+ [-\d.]+ ([\d.]+) ([\d.]+)"/.exec(svg);
  return el('img', {
    src: 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64'),
    alt: label,
    loading: 'lazy',
    decoding: 'async',
    className: [theme === 'dark' ? 'only-dark' : 'only-light'],
    ...(bounds
      ? {
          width: Math.ceil(+bounds[1]),
          height: Math.ceil(+bounds[2]),
          style: '--diagram-min:' + Math.ceil(+bounds[1] * 0.75) + 'px',
        }
      : {}),
  });
}

export async function diagram(source: string, block: Element, title?: string) {
  const label = title || /^\s*accTitle\s*:\s*(.+)$/im.exec(source)?.[1] || 'Mermaid diagram';
  try {
    if (source.length > 20000 || interactive.test(source)) throw new Error('Use a static diagram.');
    const images = await Promise.all([
      renderImage(source, 'neutral', label),
      renderImage(source, 'dark', label),
    ]);
    return el('figure', { className: ['diagram'] }, [
      el(
        'div',
        { className: ['diagram-scroll'], role: 'region', tabIndex: 0, ariaLabel: label },
        images,
      ),
      ...(title ? [el('figcaption', {}, [title])] : []),
      el('details', {}, [el('summary', {}, ['View source']), block]),
    ]);
  } catch {
    return el('div', { className: ['diagram-fallback'] }, [
      el('p', { className: ['content-error'] }, [
        'Cannot draw this diagram. Check the Mermaid syntax and size, and remove links or scripts.',
      ]),
      block,
    ]);
  }
}
