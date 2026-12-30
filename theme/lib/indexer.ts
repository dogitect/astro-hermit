import type { Element, Root } from 'hast';
import { fromHtml } from 'hast-util-from-html';
import { visit } from 'unist-util-visit';
import { toText } from 'hast-util-to-text';
import type { Group } from './library';
import type { SearchEntry } from './search';

const hasClass = (node: Element, name: string) =>
  Array.isArray(node.properties.className) && node.properties.className.includes(name);

type Section = { row: SearchEntry; parts: string[]; seen: Set<Element> };
const isSection = (node: Element) => /^h[23]$/.test(node.tagName) && !!node.properties.id;

function prepare(article: Root) {
  const notes = new Map<string, Element>();
  const containers = new Set<Element>();
  function scan(node: Element) {
    // Index the example itself, excluding controls such as Copy and Select lines.
    if (hasClass(node, 'code-toolbar')) {
      node.children = node.children.filter(
        (child) => child.type === 'element' && hasClass(child, 'code-title'),
      );
    }
    if (hasClass(node, 'annotation')) notes.set(String(node.properties.id), node);
    for (const child of node.children) {
      if (child.type !== 'element') continue;
      scan(child);
      if (isSection(child) || containers.has(child)) containers.add(node);
    }
  }
  for (const child of article.children) if (child.type === 'element') scan(child);
  // Popovers live at the end of the document, away from their references.
  article.children = article.children.filter(
    (node) => node.type !== 'element' || !hasClass(node, 'annotation'),
  );
  return { notes, containers };
}

function addNotes(node: Element, current: Section, notes: Map<string, Element>) {
  visit(node, 'element', (marker) => {
    if (!hasClass(marker, 'annotation-marker')) return;
    const note = notes.get(String(marker.properties.popoverTarget));
    if (!note || current.seen.has(note)) return;
    current.seen.add(note);
    current.parts.push(toText(note));
    addNotes(note, current, notes);
  });
}

export function searchIndex(groups: Group[]) {
  const rows: SearchEntry[] = [];
  for (const { label: group, pages } of groups) {
    for (const { entry, url } of pages) {
      const title = entry.data.title;
      const html = entry.rendered?.html;
      if (html === undefined) throw new Error('Missing Markdown for ' + entry.id);
      const article = fromHtml(html, { fragment: true });
      const { notes, containers } = prepare(article);
      const sections: Section[] = [];
      function section(target: string, heading?: string): Section {
        const row = { title, group, url: target, section: heading, text: '' };
        const result = { row, parts: [], seen: new Set<Element>() };
        sections.push(result);
        return result;
      }
      // Leave a nested section when its containing tab, notice or other block ends.
      function collect(parent: Root | Element, current: Section) {
        for (const child of parent.children) {
          if (child.type === 'text') current.parts.push(child.value);
          if (child.type !== 'element') continue;
          if (containers.has(child)) {
            collect(child, current);
            continue;
          }
          const text = toText(child);
          if (isSection(child)) {
            current = section(url + '#' + child.properties.id, text.replace(/\s+/g, ' ').trim());
          } else current.parts.push(text);
          if (notes.size) addNotes(child, current, notes);
        }
      }
      const page = section(url);
      page.parts.push(entry.data.description ?? '');
      collect(article, page);
      for (const { row, parts } of sections) {
        row.text = parts.join(' ').replace(/\s+/g, ' ').trim();
        rows.push(row);
      }
    }
  }
  return rows;
}
