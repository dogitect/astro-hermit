export function bindCopy(button: HTMLButtonElement | null) {
  if (!button) return;
  const source = button.closest('.code-block')?.querySelector('pre code');
  const icon = button.querySelector('.icon');
  const label = button.querySelector('[aria-live]');
  if (!source || !icon || !label) return;

  let reset: number | undefined;
  button.hidden = false;
  const copy = async () => {
    if (button.ariaBusy === 'true') return;
    window.clearTimeout(reset);
    button.ariaBusy = 'true';
    try {
      const selected = Array.from(source.querySelectorAll('.line[data-selected]'));
      await navigator.clipboard.writeText(
        selected.length ? selected.map((row) => row.textContent).join('\n') : source.textContent,
      );
      icon.className = 'icon icon-check';
      label.textContent = 'Copied';
    } catch {
      icon.className = 'icon icon-triangle-alert';
      label.textContent = 'Copy failed';
    } finally {
      button.ariaBusy = 'false';
      reset = window.setTimeout(() => {
        icon.className = 'icon icon-copy';
        label.textContent = 'Copy';
      }, 2400);
    }
  };
  button.addEventListener('click', copy);
  return () => {
    window.clearTimeout(reset);
    button.removeEventListener('click', copy);
  };
}
