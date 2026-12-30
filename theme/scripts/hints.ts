// Position against the actual trigger, including a marker inside another open note.
const anchors = new Map<HTMLElement, HTMLElement>();
function place(box: HTMLElement, target: HTMLElement) {
  const rect = target.getBoundingClientRect();
  const { width, height } = box.getBoundingClientRect();
  const right = document.documentElement.clientWidth - width - 12;
  const bottom = innerHeight - height - 12;
  const x = rect.left + (rect.width - width) / 2;
  const y = rect.bottom + 6 <= bottom ? rect.bottom + 6 : rect.top - height - 6;
  box.style.left = Math.max(12, Math.min(right, x)) + 'px';
  box.style.top = Math.max(12, Math.min(bottom, y)) + 'px';
}
function reposition() {
  for (const [box, target] of anchors) {
    const r = target.getBoundingClientRect();
    if (
      !r.width ||
      !r.height ||
      r.bottom <= 0 ||
      r.top >= innerHeight ||
      r.right <= 0 ||
      r.left >= innerWidth
    ) {
      box.hidePopover();
      continue;
    }
    place(box, target);
  }
}
window.addEventListener('resize', reposition);
document.addEventListener('scroll', reposition, { capture: true, passive: true });

// Images and fonts can change the size of an open note.
const noteLayout = new ResizeObserver(reposition);
for (const box of document.querySelectorAll<HTMLElement>('.prose .annotation')) {
  function anchor(source: Element | null) {
    const marker =
      source instanceof HTMLButtonElement && source.popoverTargetElement === box
        ? source
        : document.querySelector<HTMLButtonElement>(
            `.annotation-marker[popovertarget="${CSS.escape(box.id)}"]`,
          );
    if (!marker) return;
    // A closed popover has no layout box. Measure it while invisible in beforetoggle,
    // so its first paint and the first keyboard focus both use the final position.
    box.style.display = 'block';
    place(box, marker);
    box.style.removeProperty('display');
    box.style.visibility = 'visible';
    anchors.set(box, marker);
    noteLayout.observe(box);
  }
  box.addEventListener('beforetoggle', (event) => {
    if (event.newState === 'open') {
      anchor(event.source ?? document.activeElement);
    } else {
      noteLayout.unobserve(box);
      anchors.delete(box);
      box.style.removeProperty('visibility');
    }
  });
  box.dataset.ready = '';
  // A reader can activate the native button while this module is loading.
  if (box.matches(':popover-open')) anchor(document.activeElement);
}

const hints = document.querySelectorAll<HTMLElement>(
  '.prose a[title],.prose .hint[title],.prose .inline-icon[title],.prose [data-footnote-ref]',
);
if (hints.length) {
  const tip = document.createElement('div');
  tip.popover = 'manual';
  tip.id = 'hermit-tooltip';
  tip.className = 'reader-tooltip';
  tip.role = 'tooltip';
  document.body.append(tip);
  let target: HTMLElement | undefined;
  let timer: number | undefined;
  let previous: string | null = null;
  function close() {
    clearTimeout(timer);
    if (!target) return;
    if (previous) target.setAttribute('aria-describedby', previous);
    else target.removeAttribute('aria-describedby');
    target = undefined;
    anchors.delete(tip);
    tip.hidePopover();
  }
  const leave = () => {
    clearTimeout(timer);
    timer = window.setTimeout(close, 140);
  };
  tip.addEventListener('pointerenter', () => clearTimeout(timer));
  tip.addEventListener('pointerleave', leave);
  tip.addEventListener('toggle', () => {
    if (!tip.matches(':popover-open')) close();
  });
  for (const trigger of hints) {
    let content = trigger.title;
    if (trigger.hasAttribute('data-footnote-ref')) {
      const note = document.getElementById(trigger.getAttribute('href')?.slice(1) ?? '');
      const copy = note?.cloneNode(true);
      if (copy instanceof HTMLElement) {
        copy.querySelectorAll('[data-footnote-backref]').forEach((el) => el.remove());
        content = copy.textContent.replace(/\s+/g, ' ').trim();
      }
    }
    if (!content) continue;
    trigger.removeAttribute('title');
    const show = () => {
      clearTimeout(timer);
      if (target === trigger) return;
      close();
      target = trigger;
      previous = trigger.getAttribute('aria-describedby');
      trigger.setAttribute('aria-describedby', [previous, tip.id].filter(Boolean).join(' '));
      tip.textContent = content;
      tip.showPopover();
      anchors.set(tip, trigger);
      place(tip, trigger);
    };
    trigger.addEventListener('pointerenter', show);
    trigger.addEventListener('pointerleave', (e) => {
      if (e.pointerType !== 'touch' && !trigger.matches(':focus-visible')) leave();
    });
    trigger.addEventListener('focus', show);
    trigger.addEventListener('blur', close);
    trigger.addEventListener('click', () => {
      if (trigger.matches('a')) close();
      else show();
    });
  }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') close();
  });
  document.addEventListener('pointerdown', (e) => {
    if (e.target instanceof Node && !target?.contains(e.target) && !tip.contains(e.target)) close();
  });
}

export {};
