import { Radio } from '@base-ui/react/radio';
import { RadioGroup } from '@base-ui/react/radio-group';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { palette, previewAccents } from '../lib/palette.mjs';
import { bindCopy } from '../scripts/code';
import './accent-preview.css';

export default function AccentPreview({ configured }: { configured: string }) {
  const [target, setTarget] = useState<HTMLElement | null>(null);
  const [selected, setSelected] = useState(configured);
  const choices = previewAccents.some(({ value }) => value === configured)
    ? previewAccents
    : [...previewAccents, { label: 'Site colour', value: configured }];

  useEffect(() => {
    const state = document.documentElement.dataset;
    const saved = previewAccents.find(({ value }) => value === state.preview);
    setSelected(saved?.value ?? configured);
    setTarget(document.querySelector('[data-hermit-accent-preview]'));
  }, [configured]);

  function choose(value: string) {
    const state = document.documentElement.dataset;
    setSelected(value);
    if (value === configured) delete state.preview;
    else state.preview = value;
    if (!state.previewKey) return;
    try {
      if (value === configured) sessionStorage.removeItem(state.previewKey);
      else sessionStorage.setItem(state.previewKey, value);
    } catch {
      state.storage = 'unavailable';
    }
  }

  if (!target) return null;
  return createPortal(
    <>
      <RadioGroup
        aria-label="Preview accent"
        className="flex flex-wrap gap-1.5"
        value={selected}
        onValueChange={choose}
      >
        {choices.map(({ label, value }) => {
          const colors = palette(value);
          return (
            <Radio.Root
              key={value}
              value={value}
              className="inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-md border border-line px-2 text-[13px] font-medium text-body hover:border-accent data-checked:border-accent data-checked:bg-current-row data-checked:text-accent max-[1200px]:min-h-11"
            >
              <span
                className="swatch-dot"
                style={{ color: 'light-dark(' + colors.light[0] + ', ' + colors.dark[0] + ')' }}
                aria-hidden="true"
              >
                <Radio.Indicator className="icon icon-check" />
              </span>
              {label}
            </Radio.Root>
          );
        })}
      </RadioGroup>
      <div className="code-block mt-3">
        <div className="code-toolbar">
          <span className="icon icon-file-code" aria-hidden="true" />
          <span className="code-title">_config.yaml</span>
          <span className="code-language">YAML</span>
          <button key={selected} ref={bindCopy} type="button" className="code-copy">
            <span className="icon icon-copy" aria-hidden="true" />
            <span aria-live="polite">Copy</span>
          </button>
        </div>
        <pre role="region" aria-label="Accent example" tabIndex={0}>
          <code>
            {'theme:\n  accent: '}
            <span className="text-accent">'{selected}'</span>
          </code>
        </pre>
      </div>
      <button
        className="mt-1 min-h-8 text-[13px] font-medium text-accent hover:underline max-[1200px]:min-h-11"
        onClick={() => choose(configured)}
        type="button"
      >
        {configured === 'blue' ? 'Reset to blue' : 'Reset to site colour'}
      </button>
    </>,
    target,
  );
}
