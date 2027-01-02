import { fragmentId, restoringPosition } from './fragment';

const sets = Array.from(document.querySelectorAll<HTMLElement>('.prose .content-tabs'));
const storageKey = (name: string) =>
  'hermit-tab:' + document.documentElement.dataset.base + ':' + name;

function selected(name: string) {
  try {
    return sessionStorage.getItem(storageKey(name));
  } catch {
    return null;
  }
}

function setup(set: HTMLElement) {
  const list = set.querySelector<HTMLElement>(':scope > .tab-strip');
  const tabs = Array.from(list?.querySelectorAll('a') ?? []);
  const panels = Array.from(set.querySelectorAll<HTMLElement>(':scope > .tab-panel'));
  if (!list || !tabs.length || panels.length !== tabs.length) return;
  const name = set.dataset.sync;
  list.setAttribute('role', 'tablist');
  list.ariaLabel = 'Examples';
  function activate(index: number) {
    tabs.forEach((tab, i) => {
      const current = i === index;
      tab.ariaSelected = String(current);
      tab.tabIndex = current ? 0 : -1;
      panels[i].hidden = !current;
    });
  }
  function choose(index: number) {
    activate(index);
    if (!name) return;
    const label = tabs[index].textContent;
    try {
      sessionStorage.setItem(storageKey(name), label);
    } catch {
      document.documentElement.dataset.storage = 'unavailable';
    }
    for (const other of sets) {
      if (other !== set && other.dataset.sync === name)
        other.dispatchEvent(new CustomEvent('hermit:select-tab', { detail: label }));
    }
  }
  function byLabel(label: string | null) {
    const i = tabs.findIndex((t) => t.textContent === label);
    if (i !== -1) activate(i);
  }
  set.addEventListener('hermit:select-tab', (e) => {
    if (e instanceof CustomEvent) byLabel(e.detail);
  });
  tabs.forEach((tab, i) => {
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', panels[i].id);
    panels[i].setAttribute('role', 'tabpanel');
    panels[i].setAttribute('aria-labelledby', tab.id);
    panels[i].tabIndex = 0;
    tab.addEventListener('click', (event) => {
      if (event.button !== 0 || event.altKey || event.metaKey || event.ctrlKey || event.shiftKey)
        return;
      event.preventDefault();
      choose(i);
      if (location.hash !== tab.hash) history.pushState(null, '', tab.hash);
    });
    tab.addEventListener('keydown', (event) => {
      const next = new Map([
        ['ArrowRight', (i + 1) % tabs.length],
        ['ArrowLeft', (i + tabs.length - 1) % tabs.length],
        ['Home', 0],
        ['End', tabs.length - 1],
        [' ', i],
      ]).get(event.key);
      if (next === undefined) return;
      event.preventDefault();
      tabs[next].focus();
      tabs[next].click();
    });
  });
  activate(0);
  if (name) byLabel(selected(name));
  set.dataset.ready = '';
  return (target: HTMLElement) => {
    const i = panels.findIndex((p) => p.contains(target));
    if (i !== -1) choose(i);
  };
}

const reveal = sets.map(setup);
document.addEventListener('hermit:reveal', (e) => {
  const target = e.target;
  if (target instanceof HTMLElement) for (const show of reveal) show?.(target);
});
function followHash(restore = false) {
  const id = fragmentId(location.hash).replace(/^(code-\d+-L\d+)-L\d+$/, '$1');
  const target = document.getElementById(id);
  if (!target || !(target.closest('.tab-panel') || target.matches('details.notice > div'))) return;
  for (let parent = target.parentElement; parent; parent = parent.parentElement) {
    if (parent instanceof HTMLDetailsElement) parent.open = true;
  }
  for (const show of reveal) show?.(target);
  const top = target.matches('.tab-panel') ? target.parentElement : target;
  if (!restore) top?.scrollIntoView({ block: 'start' });
}
window.addEventListener('hashchange', () => followHash());
followHash(restoringPosition());

export {};
