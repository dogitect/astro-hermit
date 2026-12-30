import { useEffect, useRef, useState } from 'react';

const modes = ['light', 'dark', 'system'] as const;
type Mode = (typeof modes)[number];
const label = (mode: Mode) => mode[0].toUpperCase() + mode.slice(1);

export default function Appearance() {
  const host = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<Mode>('system');
  const [menu, setMenu] = useState<typeof import('./ui/dropdown-menu')>();
  const pending = useRef<symbol | null>(null);
  const firstFocus = useRef<'first' | 'last' | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const state = document.documentElement.dataset;
    const device = matchMedia('(prefers-color-scheme: dark)');
    const sync = () => {
      if (state.mode === 'system') state.theme = device.matches ? 'dark' : 'light';
    };
    setMode(modes.find((value) => value === state.mode) ?? 'system');
    sync();
    setReady(true);
    device.addEventListener('change', sync);
    return () => device.removeEventListener('change', sync);
  }, []);

  function select(value: Mode) {
    const state = document.documentElement.dataset;
    state.mode = value;
    state.theme =
      value === 'system'
        ? matchMedia('(prefers-color-scheme: dark)').matches
          ? 'dark'
          : 'light'
        : value;
    setMode(value);
    try {
      localStorage.setItem('hermit-mode:' + state.base, value);
    } catch {
      state.storage = 'unavailable';
    }
  }

  async function open(button: HTMLButtonElement, focus: 'first' | 'last' | null) {
    if (pending.current) return;
    const request = Symbol();
    pending.current = request;
    button.focus({ preventScroll: true });
    try {
      const module = await import('./ui/dropdown-menu');
      if (pending.current !== request || document.activeElement !== button) return;
      firstFocus.current = focus;
      setMenu(module);
    } catch (error) {
      console.error('Could not load the appearance menu.', error);
    } finally {
      if (pending.current === request) pending.current = null;
    }
  }

  const contents = (
    <>
      <span className="icon icon-sun" aria-hidden="true" />
      <span className="icon icon-moon" aria-hidden="true" />
      {modes.map((value) => (
        <span key={value} data-label={value}>
          {label(value)}
        </span>
      ))}
    </>
  );
  if (!menu)
    return (
      <div className="appearance-host" ref={host}>
        <button
          type="button"
          className="appearance"
          aria-haspopup="menu"
          aria-expanded="false"
          disabled={!ready}
          onClick={(event) => open(event.currentTarget, event.detail ? null : 'first')}
          onBlur={() => {
            pending.current = null;
          }}
          onKeyDown={(event) => {
            if (event.key === 'Escape' && pending.current) {
              event.preventDefault();
              pending.current = null;
            }
            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
              event.preventDefault();
              void open(event.currentTarget, event.key === 'ArrowDown' ? 'first' : 'last');
            }
          }}
        >
          {contents}
        </button>
      </div>
    );
  const {
    DropdownMenu,
    DropdownMenuTrigger,
    DropdownMenuContent,
    DropdownMenuRadioGroup,
    DropdownMenuRadioItem,
  } = menu;
  // Keep the portal with the controls when the sidebar moves into a native modal drawer.
  return (
    <div className="appearance-host" ref={host}>
      <DropdownMenu
        modal={false}
        defaultOpen
        onOpenChangeComplete={(opened) => {
          if (!opened || !firstFocus.current) return;
          const items = host.current?.querySelectorAll<HTMLElement>('[role=menuitemradio]');
          if (items?.length) items[firstFocus.current === 'last' ? items.length - 1 : 0].focus();
          firstFocus.current = null;
        }}
      >
        <DropdownMenuTrigger className="appearance">{contents}</DropdownMenuTrigger>
        <DropdownMenuContent container={host} side="top" sideOffset={23} aria-label="Appearance">
          <DropdownMenuRadioGroup value={mode} onValueChange={select}>
            {modes.map((value) => (
              <DropdownMenuRadioItem key={value} value={value}>
                {label(value)}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
