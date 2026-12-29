import { useEffect, useRef, useState } from 'react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from './ui/dropdown-menu';

const modes = ['light', 'dark', 'system'] as const;
type Mode = (typeof modes)[number];
const label = (mode: Mode) => mode[0].toUpperCase() + mode.slice(1);

export default function Appearance() {
  const host = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<Mode>('system');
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

  // Keep the portal with the controls when the sidebar moves into a native modal drawer.
  return (
    <div className="appearance-host" ref={host}>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger className="appearance" disabled={!ready}>
          <span className="icon icon-sun" aria-hidden="true" />
          <span className="icon icon-moon" aria-hidden="true" />
          {modes.map((value) => (
            <span key={value} data-label={value}>
              {label(value)}
            </span>
          ))}
        </DropdownMenuTrigger>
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
