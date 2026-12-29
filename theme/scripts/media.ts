function sortable(table: HTMLTableElement) {
  const body = table.tBodies[0];
  const header = table.tHead?.rows[0];
  if (!body || !header) return;
  const original = Array.from(body.rows);
  const collator = new Intl.Collator('en-GB', { numeric: true, sensitivity: 'base' });
  for (const [i, cell] of Array.from(header.cells).entries()) {
    if (cell.querySelector('a,button,[tabindex]') || !cell.textContent.trim()) continue;
    const button = document.createElement('button');
    button.type = 'button';
    button.append(...cell.childNodes);
    cell.append(button);
    button.addEventListener('click', () => {
      const next =
        cell.ariaSort === 'ascending'
          ? 'descending'
          : cell.ariaSort === 'descending'
            ? null
            : 'ascending';
      for (const other of header.cells) other.removeAttribute('aria-sort');
      const rows = original.slice();
      if (next) {
        cell.ariaSort = next;
        const direction = next === 'ascending' ? 1 : -1;
        rows.sort((a, b) => {
          const x = a.cells[i]?.textContent.trim() ?? '',
            y = b.cells[i]?.textContent.trim() ?? '';
          const numeric =
            x !== '' && y !== '' && Number.isFinite(Number(x)) && Number.isFinite(Number(y));
          return direction * (numeric ? Number(x) - Number(y) : collator.compare(x, y));
        });
      }
      body.append(...rows);
    });
  }
}

function enlarge(img: HTMLImageElement) {
  if (img.closest('a,button')) return;
  const open = document.createElement('button');
  open.type = 'button';
  open.className = 'zoom-open';
  open.ariaLabel = 'Enlarge image' + (img.alt ? ' of ' + img.alt : '');
  img.replaceWith(open);
  open.append(img);
  open.addEventListener('click', () => {
    const modal = document.createElement('dialog');
    modal.className = 'zoom-dialog';
    modal.ariaLabel = img.alt || 'Image';
    modal.setAttribute('closedby', 'any');
    const close = document.createElement('button');
    close.type = 'button';
    close.ariaLabel = 'Close image';
    const icon = document.createElement('span');
    icon.className = 'icon icon-x';
    close.append(icon);
    const large = new Image();
    large.src = img.currentSrc || img.src;
    large.alt = img.alt;
    modal.append(close, large);
    document.body.append(modal);
    modal.addEventListener('click', () => modal.close());
    modal.addEventListener(
      'close',
      () => {
        modal.remove();
        open.focus({ preventScroll: true });
      },
      { once: true },
    );
    modal.showModal();
  });
}

document.querySelectorAll<HTMLTableElement>('.prose table[data-sort]').forEach(sortable);
document.querySelectorAll<HTMLImageElement>('.prose img.zoomable').forEach(enlarge);

export {};
