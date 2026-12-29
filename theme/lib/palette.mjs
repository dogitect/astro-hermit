/** [interactive text and rule, current row, note background] */
export const presets = {
  blue: {
    light: ['#145BC6', '#EAF2FF', '#F0F6FF'],
    dark: ['#8BB9FF', '#1B3455', '#192A42'],
  },
  evergreen: {
    light: ['#067057', '#E1F6ED', '#F0FAF6'],
    dark: ['#74DCB9', '#153E35', '#153028'],
  },
  crimson: {
    light: ['#B62538', '#FDECEF', '#FFF3F5'],
    dark: ['#FF9CA6', '#4E232E', '#391F28'],
  },
};

/** @param {string} hex */
function channels(hex) {
  return [1, 3, 5].map((index) => parseInt(hex.slice(index, index + 2), 16));
}

/** @param {string} hex */
function luminance(hex) {
  const [r, g, b] = channels(hex).map((n) => {
    const s = n / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** @param {string} first @param {string} second */
export function contrast(first, second) {
  const a = luminance(first);
  const b = luminance(second);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

/** @param {string} a @param {string} b @param {number} amount */
function mix(a, b, amount) {
  const target = channels(b);
  return (
    '#' +
    channels(a)
      .map((v, i) =>
        Math.round(v * (1 - amount) + target[i] * amount)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
}

/** @param {string} seed @param {'light'|'dark'} mode */
function custom(seed, mode) {
  const dark = mode === 'dark';
  const page = dark ? '#14171C' : '#FFFFFF';
  const tint = mix(page, seed, dark ? 0.15 : 0.09);
  const note = mix(page, seed, dark ? 0.1 : 0.05);
  const surfaces = [page, tint, note, dark ? '#1D222A' : '#F5F7FA'];
  // Test the final quantised colour on every surface, including selected rows.
  for (let step = 0; step <= 100; step++) {
    const ink = mix(seed, dark ? '#FFFFFF' : '#000000', step / 100);
    if (surfaces.every((background) => contrast(ink, background) >= 4.5)) {
      return [ink, tint, note];
    }
  }
  return presets.blue[mode];
}

/** @param {string} accent */
export function palette(accent) {
  for (const [name, pair] of Object.entries(presets)) {
    if (accent === name || accent.toUpperCase() === pair.light[0]) return pair;
  }
  if (!/^#[\da-f]{6}$/i.test(accent)) throw new Error('Expected a six-digit hex colour.');
  return { light: custom(accent, 'light'), dark: custom(accent, 'dark') };
}

/** Display names are examples. Only the three named presets and hex values are config options. */
export const previewAccents = [
  { label: 'Blue', value: 'blue' },
  { label: 'Indigo', value: '#5145CD' },
  { label: 'Violet', value: '#843DC1' },
  { label: 'Crimson', value: 'crimson' },
  { label: 'Amber', value: '#B15A04' },
  { label: 'Evergreen', value: 'evergreen' },
  { label: 'Teal', value: '#007885' },
];

/** @param {string} selector @param {string} accent */
export function accentStyles(selector, accent) {
  const { light, dark } = palette(accent);
  /** @param {string[]} colors */
  const tokens = (colors) =>
    '--accent:' + colors[0] + ';--tint:' + colors[1] + ';--note-bg:' + colors[2] + ';';
  return (
    selector + '{' + tokens(light) + '}' + selector + '[data-theme=dark]{' + tokens(dark) + '}'
  );
}
