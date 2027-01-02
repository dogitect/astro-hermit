import { restoringPosition } from './fragment';

function selectLines(toggle: HTMLButtonElement) {
  const block = toggle.closest('.code-block');
  if (!block) return;
  const lines = Array.from(block.querySelectorAll<HTMLElement>('.line'));
  const links = Array.from(block.querySelectorAll<HTMLAnchorElement>('.line-number'));
  if (!lines.length || lines.length !== links.length) return;
  const message = document.createElement('span');
  message.className = 'sr-only';
  message.ariaLive = 'polite';
  toggle.before(message);
  let start: number | undefined;
  function select(a = -1, b = a) {
    lines.forEach((line, i) =>
      line.toggleAttribute('data-selected', i >= Math.min(a, b) && i <= Math.max(a, b)),
    );
    message.textContent =
      a < 0
        ? ''
        : a === b
          ? 'Line ' + links[a].dataset.line + ' selected'
          : 'Lines ' +
            links[Math.min(a, b)].dataset.line +
            ' to ' +
            links[Math.max(a, b)].dataset.line +
            ' selected';
  }
  const prefix = lines[0].id.split('-L')[0];
  function mode(on: boolean) {
    toggle.ariaPressed = String(on);
    toggle.textContent = on ? 'Clear selection' : 'Select lines';
    start = undefined;
    select();
    if (on) message.textContent = 'Choose a first and last line number';
  }

  function follow(restore = false) {
    const range = /^#(code-\d+)-L(\d+)-L(\d+)$/.exec(location.hash);
    mode(false);
    if (!range || range[1] !== prefix) return;
    const first = links.findIndex((link) => link.dataset.line === range[2]);
    const last = links.findIndex((link) => link.dataset.line === range[3]);
    if (first < 0 || last < first) return;
    mode(true);
    select(first, last);
    for (let parent = toggle.parentElement; parent; parent = parent.parentElement) {
      if (parent instanceof HTMLDetailsElement) parent.open = true;
    }
    toggle.dispatchEvent(new Event('hermit:reveal', { bubbles: true }));
    if (!restore) lines[first].scrollIntoView({ block: 'center' });
  }

  toggle.hidden = false;
  window.addEventListener('hashchange', () => follow());
  follow(restoringPosition());
  toggle.addEventListener('click', () => {
    const on = toggle.ariaPressed !== 'true';
    mode(on);
    if (!on && location.hash.startsWith('#' + prefix + '-L')) {
      history.replaceState(null, '', location.pathname + location.search);
    }
  });
  links.forEach((link, i) =>
    link.addEventListener('click', (event) => {
      if (
        toggle.ariaPressed !== 'true' ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      )
        return;
      event.preventDefault();
      select(start ?? i, i);
      if (start === undefined) {
        start = i;
        return;
      }
      const first = lines[Math.min(start, i)].id;
      const last = links[Math.max(start, i)].dataset.line;
      const hash = '#' + first + '-L' + last;
      if (hash !== location.hash) history.pushState(null, '', hash);
      start = undefined;
    }),
  );
  block.addEventListener('keydown', (e) => {
    if (e instanceof KeyboardEvent && e.key === 'Escape' && toggle.ariaPressed === 'true') {
      toggle.click();
      toggle.focus({ preventScroll: true });
    }
  });
}
document.querySelectorAll<HTMLButtonElement>('.prose .code-select').forEach(selectLines);
