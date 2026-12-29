import { fromHtml } from 'hast-util-from-html';
import { visit } from 'unist-util-visit';
import { toText } from 'hast-util-to-text';
import type { Group } from './library';
import type { SearchEntry } from './search';

export function searchIndex(groups: Group[]) {
  const rows: SearchEntry[] = [];
  for (const { label: group, pages } of groups) {
    for (const { entry, url } of pages) {
      const title = entry.data.title;
      const html = entry.rendered?.html;
      if (html === undefined) throw new Error('Missing Markdown for ' + entry.id);
      let row: SearchEntry = { title, group, url, text: entry.data.description ?? '' };
      rows.push(row);
      const article = fromHtml(html, { fragment: true });
      visit(article, 'element', (node) => {
        // Index the example itself. UI labels such as Copy and Select lines are not content.
        if (node.properties.className?.toString().includes('code-toolbar')) {
          node.children = node.children.filter(
            (child) =>
              child.type === 'element' &&
              child.properties.className?.toString().includes('code-title'),
          );
        }
      });
      for (const child of article.children) {
        if (child.type !== 'element') continue;
        const text = toText(child).replace(/\s+/g, ' ').trim();
        if (/^h[23]$/.test(child.tagName) && child.properties.id) {
          row = { title, group, url: url + '#' + child.properties.id, section: text, text: '' };
          rows.push(row);
        } else if (text) {
          row.text = (row.text + ' ' + text).trim().slice(0, 4096);
        }
      }
    }
  }
  return rows;
}
