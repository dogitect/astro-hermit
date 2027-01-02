import { fragmentId, restoringPosition } from './fragment';

function track(
  outline: HTMLElement,
  header: HTMLElement,
  article: HTMLElement,
  sheet: HTMLDialogElement,
) {
  const reader = outline.parentElement;
  if (!reader) return;
  const rail = outline.querySelector<HTMLElement>('.outline-rule') ?? outline;
  const links = Array.from(outline.querySelectorAll('a'));
  const entries = links.flatMap((link) => {
    const heading = document.getElementById(fragmentId(link.hash));
    if (!heading) return [];
    return [{ link, heading }];
  });
  if (!entries.length) return;

  const desktop = matchMedia('(width >= 1200px)');
  const controls = document.querySelector<HTMLElement>('.controls');
  const open = document.querySelector<HTMLButtonElement>('.outline-open');
  const close = outline.querySelector<HTMLButtonElement>('.outline-close');

  open?.addEventListener('click', () => {
    sheet.append(outline);
    sheet.showModal();
    close?.focus();
  });
  close?.addEventListener('click', () => sheet.close());
  sheet.addEventListener('close', () => {
    // A queued close event may arrive after the reader has reopened the sheet.
    if (!sheet.open) reader.append(outline);
  });
  desktop.addEventListener('change', () => {
    if (desktop.matches) sheet.close();
  });
  if (open && close) document.documentElement.dataset.outlineReady = '';

  let selected = entries[0];
  let pinnedAt: number | undefined;
  function highlight(entry: typeof selected) {
    if (selected === entry) return;
    selected.link.removeAttribute('aria-current');
    selected = entry;
    selected.link.setAttribute('aria-current', 'location');
    if (desktop.matches && rail.scrollHeight > rail.clientHeight) {
      const item = selected.link.getBoundingClientRect();
      const bounds = rail.getBoundingClientRect();
      if (item.bottom > bounds.bottom) rail.scrollTop += item.bottom - bounds.bottom;
      if (item.top < bounds.top) rail.scrollTop -= bounds.top - item.top;
    }
  }

  function update() {
    if (pinnedAt !== undefined) {
      // Hiding inactive tab panels can shorten the page and clamp the initial jump.
      const root = document.documentElement;
      pinnedAt = Math.min(pinnedAt, root.scrollHeight - root.clientHeight);
      if (pinnedAt === window.scrollY) return;
      pinnedAt = undefined;
    }
    const tools = desktop.matches ? 0 : (controls?.offsetHeight ?? 0);
    const middle = (header.getBoundingClientRect().bottom + window.innerHeight - tools) / 2;
    let current = entries[0];
    if (window.scrollY > 0) {
      for (const entry of entries) {
        if (!entry.heading.getClientRects().length) continue;
        if (entry.heading.getBoundingClientRect().top > middle) break;
        current = entry;
      }
    }
    highlight(current);
  }

  function reveal(heading: HTMLElement) {
    for (let parent = heading.parentElement; parent; parent = parent.parentElement) {
      if (parent instanceof HTMLDetailsElement) parent.open = true;
    }
    heading.dispatchEvent(new Event('hermit:reveal', { bubbles: true }));
  }

  // A direct jump can land near the page end, where a heading cannot reach the midpoint.
  function jump(entry: typeof selected, keyboard = false) {
    if (sheet.open) sheet.close();
    const { heading } = entry;
    reveal(heading);
    highlight(entry);
    // Keep fragment targets passive except for keyboard and assistive activation.
    if (keyboard) {
      if (!heading.hasAttribute('tabindex')) {
        heading.tabIndex = -1;
        heading.addEventListener('blur', () => heading.removeAttribute('tabindex'), { once: true });
      }
      heading.focus({ preventScroll: true });
    }
    heading.scrollIntoView({ block: 'start', behavior: 'instant' });
    pinnedAt = window.scrollY;
  }

  for (const entry of entries) {
    entry.link.addEventListener('click', (e) => {
      if (e.button !== 0 || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      if (location.hash !== entry.link.hash) history.pushState(null, '', entry.link.hash);
      jump(entry, e.detail === 0);
    });
  }
  let frame = 0;
  function schedule() {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      update();
    });
  }
  function fromHash(restore = false) {
    const id = fragmentId(location.hash);
    const entry = entries.find(({ heading }) => heading.id === id);
    if (entry && !restore) return jump(entry);
    // Open hidden content without overriding the browser's saved reading position.
    if (entry) reveal(entry.heading);
    schedule();
  }
  window.addEventListener('hashchange', () => fromHash());
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  new ResizeObserver(schedule).observe(article);
  const initial = () => fromHash(restoringPosition());
  if (document.readyState === 'complete') initial();
  else window.addEventListener('load', initial, { once: true });
}

const outline = document.querySelector<HTMLElement>('.reader > .page-outline');
const header = document.querySelector('header');
const article = document.querySelector('article');
const sheet = document.querySelector('.reader-sheet');
if (outline && article && header && sheet instanceof HTMLDialogElement)
  track(outline, header, article, sheet);
