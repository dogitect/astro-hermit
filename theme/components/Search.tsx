import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import { loadIndex, prepareIndex, search, suggestSpelling, type SearchIndex } from '../lib/search';
import '../styles/search.css';

const batch = 50;

interface Props {
  indexUrl: string;
}

export default function Search({ indexUrl }: Props) {
  const listId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const active = useRef<HTMLAnchorElement>(null);
  const [ready, setReady] = useState(false);
  const [index, setIndex] = useState<SearchIndex | 'idle' | 'loading' | 'error'>('idle');
  const [query, setQuery] = useState('');
  const [cursor, setCursor] = useState(0);
  const [range, setRange] = useState({ start: 0, end: batch });
  const body = useRef<HTMLDivElement>(null);
  const distanceFromBottom = useRef(0);
  const label = 'Search documentation';

  const open = useCallback(() => {
    if (!dialog.current || dialog.current.open) return;
    setIndex((previous) => (Array.isArray(previous) ? previous : 'loading'));
    setQuery('');
    setCursor(0);
    setRange({ start: 0, end: batch });
    distanceFromBottom.current = 0;
    dialog.current.showModal();
    input.current?.focus();
  }, []);

  useEffect(() => {
    function shortcut(event: globalThis.KeyboardEvent) {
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
      event.preventDefault();
      open();
    }
    document.addEventListener('keydown', shortcut);
    setReady(true);
    return () => document.removeEventListener('keydown', shortcut);
  }, [open]);

  useEffect(() => {
    if (index !== 'loading') return;
    const controller = new AbortController();
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(10000)]);
    loadIndex(indexUrl, signal).then(
      (rows) => {
        if (!controller.signal.aborted) setIndex(prepareIndex(rows));
      },
      () => {
        if (!controller.signal.aborted) setIndex('error');
      },
    );
    return () => controller.abort();
  }, [index, indexUrl]);

  const results = useMemo(() => (Array.isArray(index) ? search(index, query) : []), [index, query]);
  const suggestions = !query.trim();
  const count = results.length;
  const correction =
    !count && !suggestions && Array.isArray(index) ? suggestSpelling(index, query) : undefined;

  useLayoutEffect(() => {
    const node = body.current;
    if (node && distanceFromBottom.current) {
      node.scrollTop = node.scrollHeight - distanceFromBottom.current;
      distanceFromBottom.current = 0;
    }
  }, [range.start]);

  function extend() {
    const node = body.current;
    if (!node || !dialog.current?.open) return;
    if (range.start > 0 && node.scrollTop < node.clientHeight) {
      // Keep the same results in view when prepending a batch of variable-height links.
      distanceFromBottom.current = node.scrollHeight - node.scrollTop;
      setRange({ ...range, start: Math.max(0, range.start - batch) });
    } else if (range.end < count && node.scrollTop + 2 * node.clientHeight >= node.scrollHeight) {
      setRange({ ...range, end: range.end + batch });
    }
  }

  useEffect(() => {
    active.current?.scrollIntoView({ block: 'nearest' });
  }, [cursor, results]);

  function change(value: string) {
    setQuery(value);
    setCursor(0);
    setRange({ start: 0, end: batch });
    distanceFromBottom.current = 0;
    input.current?.focus();
  }

  function navigate(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === 'Enter') {
      event.preventDefault();
      if (correction) change(correction);
      else active.current?.click();
    } else if (count && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      const next = (cursor + step + count) % count;
      // A wrap to the end should not have to render every intervening result.
      if (next < range.start || next >= range.end) {
        const start = Math.max(0, next - batch);
        setRange({ start, end: next + batch });
      }
      setCursor(next);
    }
  }

  function status() {
    if (index === 'error') return 'Could not load the search index';
    if (!Array.isArray(index)) return 'Loading…';
    if (!index.length) return 'No searchable pages';
    if (!count) return `No results for “${query}”`;
    if (suggestions) return 'Suggested searches';
    return `${count} result${count === 1 ? '' : 's'}`;
  }

  return (
    <>
      <button
        type="button"
        className="search-trigger"
        disabled={!ready}
        aria-busy={!ready}
        aria-label={label + ' ⌘ K'}
        aria-haspopup="dialog"
        aria-keyshortcuts="Control+k Meta+k /"
        onClick={open}
      >
        <span className="icon icon-search" aria-hidden="true" />
        <span>{label}</span>
        <kbd>⌘ K</kbd>
      </button>
      <dialog className="search-dialog" ref={dialog} closedby="any" aria-label={label}>
        <div className="search-bar">
          <span className="icon icon-search" aria-hidden="true" />
          <input
            ref={input}
            role="combobox"
            aria-label={label}
            placeholder={label}
            value={query}
            aria-expanded={count > 0}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={count ? `${listId}-${cursor}` : undefined}
            autoComplete="off"
            spellCheck={false}
            onChange={(event) => change(event.currentTarget.value)}
            onKeyDown={navigate}
          />
          {query && (
            <button
              type="button"
              className="search-clear"
              aria-label="Clear search"
              onClick={() => change('')}
            >
              <span className="icon icon-x" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            className="search-close"
            aria-keyshortcuts="Escape"
            onClick={() => dialog.current?.close()}
          >
            <span>
              Esc<small className="sr-only"> Close search</small>
            </span>
            <span>Cancel</span>
          </button>
        </div>
        <div className="search-body" ref={body} onScroll={extend} data-empty={count === 0}>
          <p role="status">{status()}</p>
          {index === 'error' && (
            <button
              type="button"
              onClick={() => {
                setIndex('loading');
                input.current?.focus();
              }}
            >
              Retry
            </button>
          )}
          {Array.isArray(index) && index.length > 0 && !count && !suggestions && (
            <>
              <p>Check the spelling or try a shorter term.</p>
              <button type="button" onClick={() => change(correction ?? '')}>
                {correction ? `Search for “${correction}”` : 'Clear search'}
              </button>
            </>
          )}
          <div role="listbox" id={listId} aria-label={label} hidden={!count}>
            {results.slice(range.start, range.end).map((entry, offset) => {
              const i = range.start + offset;
              const selected = i === cursor;
              // Offer one broad topic first, followed by direct article shortcuts.
              const topic = suggestions && count > 1 && i === 0 ? entry.group : '';
              const path = ['Documentation', entry.group, entry.section && entry.title]
                .filter(Boolean)
                .join('  /  ');
              return (
                <a
                  key={entry.url}
                  id={`${listId}-${i}`}
                  role="option"
                  aria-posinset={i + 1}
                  aria-setsize={count}
                  tabIndex={-1}
                  ref={selected ? active : null}
                  aria-selected={selected}
                  href={topic ? undefined : entry.url}
                  onMouseMove={() => setCursor(i)}
                  onClick={() => (topic ? change(topic) : dialog.current?.close())}
                >
                  <span
                    className={`icon ${suggestions ? 'icon-search' : 'icon-file-text'}`}
                    aria-hidden="true"
                  />
                  <span>
                    {topic || entry.section || entry.title}
                    {!suggestions && <small>{path}</small>}
                  </span>
                  {selected && <span className="icon icon-corner-down-left" aria-hidden="true" />}
                </a>
              );
            })}
          </div>
        </div>
        <div className="search-hints">
          <span>↑ ↓ Navigate</span>
          <span>↵ Open</span>
          <span>Esc Close</span>
          <span>Search all sections</span>
        </div>
      </dialog>
    </>
  );
}
