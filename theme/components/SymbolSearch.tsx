import { Input } from '@base-ui/react/input';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { icons } from '../lib/icons.mjs';

interface SymbolMatch {
  name: string;
  emoji?: string;
}

// Only the guide with an explicit search example receives the shortcode data.
export default function SymbolSearch({ emojis }: { emojis: Record<string, string> }) {
  const [target, setTarget] = useState<HTMLElement | null>(null);
  const [query, setQuery] = useState('');
  const [message, setMessage] = useState('');
  const action = useRef(0);
  useEffect(() => {
    setTarget(document.querySelector('[data-hermit-symbol-search]'));
  }, []);
  if (!target) return null;
  const term = query
    .trim()
    .toLowerCase()
    .replace(/^:icon\[|\]$|^:|:$/g, '')
    .replace(/[-_ ]+/g, ' ');
  const matches: SymbolMatch[] = term
    ? [
        ...icons.map((name) => ({ name })),
        ...Object.entries(emojis).map(([name, emoji]) => ({ name, emoji })),
      ]
        .filter(({ name }) => name.replace(/[-_ ]+/g, ' ').includes(term))
        .sort((a, b) => a.name.length - b.name.length)
    : [];

  async function copy(text: string) {
    const id = ++action.current;
    try {
      await navigator.clipboard.writeText(text);
      if (id === action.current) setMessage('Copied ' + text);
    } catch {
      if (id === action.current)
        setMessage('Copy failed. Select the shortcode and copy it manually.');
    }
  }

  return createPortal(
    <>
      <label className="flex items-center gap-2 rounded-md border border-line bg-page px-3 focus-within:outline-2 focus-within:outline-accent focus-within:outline-offset-2">
        <span className="icon icon-search text-muted" aria-hidden="true" />
        <Input
          type="search"
          aria-label="Find an icon or emoji"
          placeholder="Find an icon or emoji"
          className="focus-visible:outline-none! min-h-9 min-w-0 grow text-sm text-ink placeholder:text-muted max-[900px]:min-h-11"
          value={query}
          onValueChange={(value) => {
            action.current++;
            setMessage('');
            setQuery(value);
          }}
        />
      </label>
      <div role="status" className="text-sm text-muted empty:hidden mt-2">
        {message ||
          (term &&
            (matches.length === 0
              ? 'No matching symbols'
              : matches.length > 12
                ? 'First 12 matches. Type more to narrow the list.'
                : matches.length === 1
                  ? '1 match'
                  : matches.length + ' matches'))}
      </div>
      <div className="mt-2 flex flex-wrap gap-2 empty:hidden">
        {matches.slice(0, 12).map(({ name, emoji }) => {
          const code = emoji ? ':' + name + ':' : ':icon[' + name + ']';
          return (
            <button
              key={code}
              type="button"
              aria-label={'Copy ' + code}
              className="flex max-w-full items-center gap-2 rounded-md border border-line px-2 text-sm min-h-8 text-body hover:text-accent hover:border-accent max-[900px]:min-h-11"
              onClick={() => copy(code)}
            >
              {emoji ? (
                <span aria-hidden="true">{emoji}</span>
              ) : (
                <span className={'icon icon-' + name} aria-hidden="true" />
              )}
              <span className="select-text font-(family-name:--mono) text-[13px]">{code}</span>
            </button>
          );
        })}
      </div>
    </>,
    target,
  );
}
