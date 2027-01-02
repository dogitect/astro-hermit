import { icons } from '../lib/icons.mjs';

function normalise(name: string) {
  return name.replace(/[-_ ]+/g, ' ');
}

function mount(target: HTMLElement, template: HTMLTemplateElement) {
  const content = template.content;
  const input = content.querySelector('input');
  const status = content.querySelector('[role=status]');
  const results = content.querySelector('[data-results]');
  const button = content.querySelector('button');
  const data = content.querySelector<HTMLTemplateElement>('template[data-emojis]');
  if (!input || !status || !results || !button || !data) return;

  // The page embeds only the shortcode map as escaped text, never executable markup.
  const emojis: unknown = JSON.parse(data.content.textContent);
  if (!emojis || typeof emojis !== 'object' || Array.isArray(emojis)) return;
  const symbols = [
    ...icons.map((name) => ({ name, emoji: '' })),
    ...Object.entries(emojis).map(([name, emoji]) => {
      if (typeof emoji !== 'string') throw new TypeError('Expected a Unicode emoji.');
      return { name, emoji };
    }),
  ]
    .sort((a, b) => a.name.length - b.name.length)
    .map(({ name, emoji }) => ({ name, emoji, term: normalise(name) }));
  button.remove();
  data.remove();

  let action = 0;
  input.addEventListener('input', () => {
    action++;
    status.textContent = '';
    results.replaceChildren();
    const term = normalise(
      input.value
        .trim()
        .toLowerCase()
        .replace(/^:icon\[|\]$|^:|:$/g, ''),
    );
    if (!term) return;
    const matches = symbols.filter((symbol) => symbol.term.includes(term));
    status.textContent =
      matches.length === 0
        ? 'No matching symbols'
        : matches.length > 12
          ? 'First 12 matches. Type more to narrow the list.'
          : matches.length === 1
            ? '1 match'
            : matches.length + ' matches';
    for (const { name, emoji } of matches.slice(0, 12)) {
      const code = emoji ? ':' + name + ':' : ':icon[' + name + ']';
      const result = document.importNode(button, true);
      const symbol = result.firstElementChild;
      const label = result.lastElementChild;
      if (!symbol || !label) continue;
      if (emoji) symbol.textContent = emoji;
      else symbol.className = 'icon icon-' + name;
      label.textContent = code;
      result.ariaLabel = 'Copy ' + code;
      result.addEventListener('click', async () => {
        const id = ++action;
        try {
          await navigator.clipboard.writeText(code);
          if (id === action) status.textContent = 'Copied ' + code;
        } catch {
          if (id === action)
            status.textContent = 'Copy failed. Select the shortcode and copy it manually.';
        }
      });
      results.append(result);
    }
  });
  target.append(content);
  template.remove();
}

const target = document.querySelector<HTMLElement>('.prose [data-hermit-symbol-search]');
const template = document.querySelector<HTMLTemplateElement>('template[data-symbol-search]');
if (target && template) mount(target, template);
