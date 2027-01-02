import { bindCopy } from './code';

function mount(target: HTMLElement, template: HTMLTemplateElement) {
  const content = template.content;
  const options = Array.from(content.querySelectorAll<HTMLButtonElement>('[role=radio]'));
  const configured = options.find((option) => option.ariaChecked === 'true');
  const sample = content.querySelector('code span');
  const button = content.querySelector<HTMLButtonElement>('.code-copy');
  const reset = content.querySelector<HTMLButtonElement>('[data-reset]');
  if (!configured || !sample || !button || !reset) return;

  const state = document.documentElement.dataset;
  const initial = options.find((option) => option.value === state.preview) ?? configured;
  const copyTemplate = document.importNode(button, true);
  let copy = button;
  let unbind = bindCopy(copy);

  const select = (option: HTMLButtonElement) => {
    for (const choice of options) {
      choice.ariaChecked = String(choice === option);
      choice.tabIndex = choice === option ? 0 : -1;
    }
    sample.textContent = "'" + option.value + "'";
  };

  function choose(option: HTMLButtonElement) {
    if (option.ariaChecked !== 'true') {
      select(option);
      // Keep feedback from an earlier clipboard request with its original snippet.
      unbind?.();
      const fresh = document.importNode(copyTemplate, true);
      copy.replaceWith(fresh);
      copy = fresh;
      unbind = bindCopy(copy);
    }
    if (option === configured) delete state.preview;
    else state.preview = option.value;
    if (!state.previewKey) return;
    try {
      if (option === configured) sessionStorage.removeItem(state.previewKey);
      else sessionStorage.setItem(state.previewKey, option.value);
    } catch {
      state.storage = 'unavailable';
    }
  }

  options.forEach((option, index) => {
    option.addEventListener('click', () => choose(option));
    option.addEventListener('keydown', (event) => {
      // Radios use Space for activation. Leave page and browser navigation shortcuts alone.
      if (event.key === 'Enter') event.preventDefault();
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      const forward = event.key === 'ArrowRight' || event.key === 'ArrowDown';
      if (!forward && event.key !== 'ArrowLeft' && event.key !== 'ArrowUp') return;
      event.preventDefault();
      const next = (index + (forward ? 1 : -1) + options.length) % options.length;
      choose(options[next]);
      options[next].focus();
    });
  });
  reset.addEventListener('click', () => choose(configured));
  select(initial);
  target.append(content);
  template.remove();
}

const target = document.querySelector<HTMLElement>('.prose [data-hermit-accent-preview]');
const template = document.querySelector<HTMLTemplateElement>('template[data-accent-preview]');
if (target && template) mount(target, template);
