export function bindMenu(
  trigger: HTMLButtonElement,
  menu: HTMLElement,
  select: (value: string) => void,
) {
  const items = Array.from(menu.querySelectorAll<HTMLButtonElement>('[role=menuitemradio]'));
  function close(restoreFocus = false) {
    menu.hidden = true;
    trigger.ariaExpanded = 'false';
    if (restoreFocus) trigger.focus({ preventScroll: true });
  }
  function dismissOutside(event: Event) {
    const target = event.target;
    if (
      !menu.hidden &&
      target instanceof Node &&
      !menu.contains(target) &&
      !trigger.contains(target)
    )
      close();
  }
  document.addEventListener('pointerdown', dismissOutside);
  document.addEventListener('focusin', dismissOutside);
  matchMedia('(min-width: 1200px)').addEventListener('change', () => close());

  for (const item of items) {
    item.addEventListener('click', () => {
      select(item.value);
      close(true);
    });
    item.addEventListener('pointermove', (event) => {
      if (event.pointerType !== 'touch') item.focus({ preventScroll: true });
    });
  }
  menu.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' || (event.key === 'Tab' && event.shiftKey)) {
      event.preventDefault();
      close(true);
      return;
    }
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const current = items.findIndex((item) => item === document.activeElement);
    let next: HTMLButtonElement | undefined;
    switch (event.key) {
      case 'ArrowDown':
        next = items[(current + 1) % items.length];
        break;
      case 'ArrowUp':
        next = items[current <= 0 ? items.length - 1 : current - 1];
        break;
      case 'Home':
        next = items[0];
        break;
      case 'End':
        next = items.at(-1);
        break;
      default:
        if (event.key.length === 1)
          next = items.find((item) => item.value.startsWith(event.key.toLowerCase()));
    }
    if (next) {
      event.preventDefault();
      next.focus();
    }
  });

  return (focus: 'first' | 'last' | null) => {
    if (!menu.hidden) return close(true);
    for (const item of items)
      item.ariaChecked = String(item.value === document.documentElement.dataset.mode);
    trigger.ariaExpanded = 'true';
    menu.hidden = false;
    const target = focus === 'first' ? items[0] : focus === 'last' ? items.at(-1) : menu;
    target?.focus();
  };
}
