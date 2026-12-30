const root = document.documentElement;
const state = root.dataset;
const desktop = matchMedia('(min-width: 1200px)');
function bindTree(side: HTMLElement, toggle: HTMLButtonElement, dialog: HTMLDialogElement) {
  const parent = side.parentElement;
  if (!parent) return;

  function sync() {
    const expanded = desktop.matches ? !root.hasAttribute('data-collapsed') : dialog.open;
    toggle.ariaExpanded = String(expanded);
    toggle.ariaLabel = (expanded ? toggle.dataset.close : toggle.dataset.open) ?? null;
    const active = side.querySelector<HTMLElement>('[aria-current="page"]');
    const tree = side.querySelector<HTMLElement>('nav');
    if (expanded && active && tree) {
      const item = active.getBoundingClientRect();
      const region = tree.getBoundingClientRect();
      if (item.top < region.top || item.bottom > region.bottom) {
        const group = active.closest('details')?.getBoundingClientRect() ?? item;
        tree.scrollTop += Math.max(group.top - region.top - 20, item.bottom - region.bottom + 20);
      }
    }
  }

  toggle.addEventListener('click', () => {
    if (desktop.matches) {
      const hidden = root.toggleAttribute('data-collapsed');
      try {
        localStorage.setItem('hermit-tree:' + state.base, hidden ? 'closed' : 'open');
      } catch {
        state.storage = 'unavailable';
      }
      sync();
    } else if (dialog.open) {
      dialog.close();
    } else {
      dialog.append(side);
      dialog.showModal();
      sync();
      (side.querySelector<HTMLElement>('[aria-current="page"]') ?? toggle).focus({
        preventScroll: true,
      });
    }
  });
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    parent.prepend(side);
    sync();
    toggle.focus({ preventScroll: true });
  });
  desktop.addEventListener('change', () => {
    if (desktop.matches && dialog.open) dialog.close();
    sync();
  });
  state.treeReady = '';
  sync();
}
const side = document.querySelector<HTMLElement>('.reader > .sidebar');
const toggle = document.querySelector<HTMLButtonElement>('.tree-toggle');
const drawer = document.querySelector('.reader-drawer');
if (side && toggle && drawer instanceof HTMLDialogElement) bindTree(side, toggle, drawer);
