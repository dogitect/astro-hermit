function bindAppearance(trigger: HTMLButtonElement, menu: HTMLElement) {
  const state = document.documentElement.dataset;
  const device = matchMedia('(prefers-color-scheme: dark)');
  function sync() {
    state.theme =
      state.mode === 'light' || state.mode === 'dark'
        ? state.mode
        : device.matches
          ? 'dark'
          : 'light';
  }
  sync();
  device.addEventListener('change', sync);

  function select(value: string) {
    state.mode = value;
    sync();
    try {
      localStorage.setItem('hermit-mode:' + state.base, value);
    } catch {
      state.storage = 'unavailable';
    }
  }

  let toggle: ReturnType<typeof import('./dropdown-menu').bindMenu> | undefined;
  let pending: symbol | undefined;
  async function open(focus: 'first' | 'last' | null) {
    if (toggle) return toggle(focus);
    if (pending) return;
    const request = Symbol();
    pending = request;
    trigger.focus({ preventScroll: true });
    try {
      const { bindMenu } = await import('./dropdown-menu');
      if (pending !== request || document.activeElement !== trigger) return;
      toggle = bindMenu(trigger, menu, select);
      toggle(focus);
    } catch (error) {
      console.error('Could not load the appearance menu.', error);
    } finally {
      if (pending === request) pending = undefined;
    }
  }

  trigger.addEventListener('blur', () => {
    pending = undefined;
  });
  trigger.addEventListener('click', (event) => void open(event.detail ? null : 'first'));
  trigger.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && pending) {
      event.preventDefault();
      pending = undefined;
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      void open(event.key === 'ArrowDown' ? 'first' : 'last');
    }
  });
  trigger.disabled = false;
}

const trigger = document.querySelector<HTMLButtonElement>('.appearance');
const menu = document.querySelector<HTMLElement>('.appearance-host [role=menu]');
if (trigger && menu) bindAppearance(trigger, menu);

export {};
