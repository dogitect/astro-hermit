export interface SearchEntry {
  title: string;
  section?: string;
  group: string;
  text: string;
  url: string;
}

function isEntry(item: unknown): item is SearchEntry {
  return (
    typeof item === 'object' &&
    item !== null &&
    'title' in item &&
    typeof item.title === 'string' &&
    (!('section' in item) || typeof item.section === 'string') &&
    'group' in item &&
    typeof item.group === 'string' &&
    'text' in item &&
    typeof item.text === 'string' &&
    'url' in item &&
    typeof item.url === 'string' &&
    // Only root-relative site paths can become result links.
    /^\/(?!\/)[^\\\u0000-\u001f]*$/u.test(item.url)
  );
}

export async function loadIndex(url: string, signal: AbortSignal): Promise<SearchEntry[]> {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`Search index returned HTTP ${response.status}`);
  const rows: unknown = await response.json();
  if (!Array.isArray(rows) || !rows.every(isEntry)) throw new Error('Invalid search index');
  return rows;
}

function normalise(text: string) {
  return text.normalize('NFKC').toLowerCase().trim().replace(/\s+/gu, ' ');
}

export function search(index: SearchEntry[], query: string) {
  const phrase = normalise(query);
  if (!phrase) return index.filter((entry) => !entry.section).slice(0, 3);

  const terms = phrase.split(' ');
  const matches = [];
  for (const entry of index) {
    const label = normalise(entry.section || entry.title);
    const text = normalise(entry.text);
    const context = normalise(entry.section ? entry.title : entry.group);
    // A page title match alone should not repeat every heading on that page.
    if (entry.section && !terms.some((term) => label.includes(term) || text.includes(term)))
      continue;
    if (
      !terms.every((term) => label.includes(term) || text.includes(term) || context.includes(term))
    )
      continue;
    const score = label === phrase ? 4 : label.includes(phrase) ? 3 : text.includes(phrase) ? 2 : 1;
    matches.push({ entry, score });
  }
  return matches.sort((a, b) => b.score - a.score).map(({ entry }) => entry);
}

// Allow one typo per word, including swapped neighbours, in a real page or heading.
function closeWord(word: string, candidate: string) {
  if (word === candidate) return true;
  if (word.length < 4 || Math.abs(word.length - candidate.length) > 1) return false;
  let i = 0;
  while (word[i] === candidate[i]) i++;
  const a = word.slice(i);
  const b = candidate.slice(i);
  return (
    a.slice(1) === b ||
    b.slice(1) === a ||
    a.slice(1) === b.slice(1) ||
    (a[0] === b[1] && a[1] === b[0] && a.slice(2) === b.slice(2))
  );
}

export function suggestSpelling(index: SearchEntry[], query: string) {
  const terms = normalise(query).split(' ');
  for (const entry of index) {
    const words = (entry.section || entry.title).split(/\s+/u);
    for (let start = 0; start + terms.length <= words.length; start++) {
      if (terms.every((term, i) => closeWord(term, normalise(words[start + i])))) {
        return words.slice(start, start + terms.length).join(' ');
      }
    }
  }
}
