import {
  loadIndex,
  prepareIndex,
  search,
  suggestSpelling,
  type SearchEntry,
  type SearchIndex,
} from '../lib/search';

const batch = 50;

function icon(name: string) {
  const node = document.createElement('span');
  node.className = 'icon icon-' + name;
  node.setAttribute('aria-hidden', 'true');
  return node;
}

function bindSearch(trigger: HTMLButtonElement, dialog: HTMLDialogElement, indexUrl: string) {
  const input = dialog.querySelector('input');
  const clear = dialog.querySelector<HTMLButtonElement>('.search-clear');
  const close = dialog.querySelector<HTMLButtonElement>('.search-close');
  const body = dialog.querySelector<HTMLElement>('.search-body');
  const status = body?.querySelector('[role="status"]');
  const hint = body?.querySelector<HTMLParagraphElement>('p:not([role])');
  const action = body?.querySelector('button');
  const list = body?.querySelector<HTMLElement>('[role="listbox"]');
  if (!input || !clear || !close || !body || !status || !hint || !action || !list) return;

  let index: SearchIndex | 'idle' | 'loading' | 'error' = 'idle';
  let results: SearchEntry[] = [];
  let correction: string | undefined;
  let first = 0;
  let cursor = 0;
  let active: HTMLAnchorElement | undefined;
  const marker = icon('corner-down-left');

  const options = (start: number, end: number) => {
    const fragment = document.createDocumentFragment();
    const suggestions = !input.value.trim();
    const count = results.length;
    for (let i = start; i < Math.min(end, count); i++) {
      const entry = results[i];
      // Offer one broad topic first, followed by direct article shortcuts.
      const topic = suggestions && count > 1 && i === 0 ? entry.group : '';
      const link = document.createElement('a');
      // Article bookmarks take precedence over dynamically inserted options.
      const base = list.id + '-' + i;
      link.id = base;
      for (let n = 2; document.getElementById(link.id); n++) link.id = base + '-' + n;
      link.role = 'option';
      link.ariaPosInSet = String(i + 1);
      link.ariaSetSize = String(count);
      link.ariaSelected = 'false';
      link.tabIndex = -1;
      if (topic) link.dataset.topic = topic;
      else link.href = entry.url;

      const label = document.createElement('span');
      label.textContent = topic || entry.section || entry.title;
      if (!suggestions) {
        const path = document.createElement('small');
        path.textContent = ['Documentation', entry.group, entry.section && entry.title]
          .filter(Boolean)
          .join('  /  ');
        label.append(path);
      }
      link.append(icon(suggestions ? 'search' : 'file-text'), label);
      fragment.append(link);
    }
    return fragment;
  };

  const select = (next: number) => {
    // A wrap to the end should not have to render every intervening result.
    if (next < first || next >= first + list.childElementCount) {
      first = Math.max(0, next - batch);
      list.replaceChildren();
      list.append(options(first, next + batch));
    }
    const link = list.children.item(next - first);
    if (!(link instanceof HTMLAnchorElement) || link === active) return;
    if (active) active.ariaSelected = 'false';
    cursor = next;
    active = link;
    link.ariaSelected = 'true';
    link.append(marker);
    input.setAttribute('aria-activedescendant', link.id);
    link.scrollIntoView({ block: 'nearest' });
  };

  body.addEventListener('scroll', () => {
    if (!dialog.open) return;
    const end = first + list.childElementCount;
    if (first > 0 && body.scrollTop < body.clientHeight) {
      // Keep the same results in view when prepending variable-height links.
      const distance = body.scrollHeight - body.scrollTop;
      const start = Math.max(0, first - batch);
      list.prepend(options(start, first));
      first = start;
      body.scrollTop = body.scrollHeight - distance;
    } else if (
      end < results.length &&
      body.scrollTop + 2 * body.clientHeight >= body.scrollHeight
    ) {
      list.append(options(end, end + batch));
    }
  });

  const render = () => {
    const query = input.value;
    const rows = Array.isArray(index) ? index : undefined;
    results = rows ? search(rows, query) : [];
    const count = results.length;
    const suggestions = !query.trim();
    const noMatches = !!rows?.length && !count && !suggestions;
    correction = noMatches ? suggestSpelling(rows, query) : undefined;

    if (index === 'error') status.textContent = 'Could not load the search index';
    else if (!rows) status.textContent = 'Loading…';
    else if (!rows.length) status.textContent = 'No searchable pages';
    else if (!count) status.textContent = `No results for “${query}”`;
    else if (suggestions) status.textContent = 'Suggested searches';
    else status.textContent = `${count} result${count === 1 ? '' : 's'}`;

    clear.hidden = !query;
    hint.hidden = !noMatches;
    action.hidden = index !== 'error' && !noMatches;
    if (index === 'error') action.textContent = 'Retry';
    else if (noMatches)
      action.textContent = correction ? `Search for “${correction}”` : 'Clear search';

    input.ariaExpanded = String(count > 0);
    input.removeAttribute('aria-activedescendant');
    body.dataset.empty = String(!count);
    body.scrollTop = 0;
    list.hidden = !count;
    list.replaceChildren();
    first = cursor = 0;
    active = undefined;
    marker.remove();
    if (count) select(0);
  };

  const change = (value: string) => {
    input.value = value;
    render();
    input.focus();
  };

  const load = async () => {
    index = 'loading';
    render();
    try {
      index = prepareIndex(await loadIndex(indexUrl, AbortSignal.timeout(10000)));
    } catch {
      index = 'error';
    }
    render();
  };

  const open = () => {
    if (dialog.open) return;
    input.value = '';
    if (index === 'idle' || index === 'error') void load();
    else render();
    dialog.showModal();
    input.focus();
  };

  trigger.addEventListener('click', open);
  close.addEventListener('click', () => dialog.close());
  clear.addEventListener('click', () => change(''));
  action.addEventListener('click', () => {
    if (index === 'error') {
      void load();
      input.focus();
    } else change(correction ?? '');
  });

  list.addEventListener('mousemove', (event) => {
    const link = event.target instanceof Element && event.target.closest('a');
    if (link) select(Number(link.ariaPosInSet) - 1);
  });
  list.addEventListener('click', (event) => {
    const link = event.target instanceof Element && event.target.closest('a');
    if (!link) return;
    if (link.dataset.topic) change(link.dataset.topic);
    else dialog.close();
  });

  input.addEventListener('input', render);
  input.addEventListener('keydown', (event) => {
    if (event.isComposing) return;
    const count = results.length;
    if (event.key === 'Enter') {
      event.preventDefault();
      if (correction) change(correction);
      else active?.click();
    } else if (count && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      select((cursor + step + count) % count);
    }
  });

  document.addEventListener('keydown', (event) => {
    const command = event.ctrlKey || event.metaKey;
    if (
      event.defaultPrevented ||
      event.isComposing ||
      event.altKey ||
      event.shiftKey ||
      !(command ? event.key.toLowerCase() === 'k' : event.key === '/') ||
      document.querySelector('dialog:modal')
    )
      return;
    const target = event.target;
    if (
      target instanceof HTMLElement &&
      (target.isContentEditable || target.closest('input, textarea, select, [role="textbox"]'))
    )
      return;
    if (target instanceof HTMLElement && target.closest('[role=menu]')) {
      if (!command) return;
      // The menu closes on focus change. Give the dialog a visible return target.
      target
        .closest('.appearance-host')
        ?.querySelector<HTMLButtonElement>('.appearance')
        ?.focus({ preventScroll: true });
    }
    event.preventDefault();
    open();
  });
  trigger.disabled = false;
  trigger.ariaBusy = 'false';
}

const trigger = document.querySelector<HTMLButtonElement>('.search-trigger');
const dialog = document.querySelector<HTMLDialogElement>('.search-dialog');
if (trigger && dialog?.dataset.indexUrl) bindSearch(trigger, dialog, dialog.dataset.indexUrl);
