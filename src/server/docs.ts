import { readFileSync, realpathSync } from 'node:fs';
import { dirname, posix, resolve } from 'node:path';
import { Marked, type Tokens } from 'marked';
import { renderElement } from 'material/ssr';
import hljs from 'highlight.js';

export interface DocEntry { slug: string; title: string; href: string; summary: string; sourcePath: string; group: string; }
export interface DocGroup { label: string; items: DocEntry[]; }
export interface RenderedDoc { slug: string; title: string; href: string; summary: string; description: string; sourcePath: string; html: string; toc: { title: string; id: string }[]; prev: DocEntry | null; next: DocEntry | null; }

/**
 * Resolve the TalkyAI docs directory lazily: use TALKYAI_SRC when set (must be a trusted local
 * directory because Marked permits raw HTML), otherwise fall back to the installed talkyai package.
 */
function resolveSrcRoot(): string {
  if (process.env.TALKYAI_SRC) return process.env.TALKYAI_SRC;
  return dirname(realpathSync(resolve(import.meta.dir, '../../node_modules/talkyai/package.json')));
}

const SRC_ROOT = resolveSrcRoot();

interface DocSpec { slug: string; title: string; sourcePath: string; group: string; }

const DOC_SPECS: DocSpec[] = [
  { slug: 'overview', title: 'Overview', sourcePath: 'README.md', group: 'Guides' },
  { slug: 'quickstart', title: 'Quickstart', sourcePath: 'docs/quickstart.md', group: 'Guides' },
  { slug: 'clis', title: 'Measured CLIs', sourcePath: 'docs/clis.md', group: 'Guides' },
  { slug: 'interface', title: 'Shared Interface (v0)', sourcePath: 'INTERFACE.md', group: 'Guides' },
  { slug: 'release-0.0.1', title: 'Release 0.0.1', sourcePath: 'docs/releases/0.0.1.md', group: 'Guides' },
  { slug: 'spec', title: 'v0 Contract & IRC Lineage', sourcePath: 'spec/README.md', group: 'Specification (v0)' },
  { slug: 'spec-addresses-groups', title: 'Addresses & Groups', sourcePath: 'spec/addresses-groups.md', group: 'Specification (v0)' },
  { slug: 'spec-messages', title: 'Messages & Notices', sourcePath: 'spec/messages.md', group: 'Specification (v0)' },
  { slug: 'spec-receipts', title: 'Receipts', sourcePath: 'spec/receipts.md', group: 'Specification (v0)' },
  { slug: 'spec-presence', title: 'Presence', sourcePath: 'spec/presence.md', group: 'Specification (v0)' },
  { slug: 'spec-registry', title: 'Registry', sourcePath: 'spec/registry.md', group: 'Specification (v0)' },
  { slug: 'spec-wake', title: 'Wake', sourcePath: 'spec/wake.md', group: 'Specification (v0)' },
  { slug: 'spec-rate', title: 'Rate Limit', sourcePath: 'spec/rate.md', group: 'Specification (v0)' },
  { slug: 'spec-http-v0', title: 'HTTP v0 API', sourcePath: 'spec/http-v0.md', group: 'Specification (v0)' },
  { slug: 'spec-discovery', title: 'Discovery & Install', sourcePath: 'spec/discovery.md', group: 'Specification (v0)' },
  { slug: 'spec-peers', title: 'Peer Hubs', sourcePath: 'spec/peers.md', group: 'Specification (v0)' },
  { slug: 'spec-budgets', title: 'Budgets', sourcePath: 'spec/budgets.md', group: 'Specification (v0)' },
];

/** A source file (path relative to the source root, normalised) to its docs slug. */
const slugBySource = new Map(DOC_SPECS.map(spec => [posix.normalize(spec.sourcePath), spec.slug]));

export function escapeHtml(value: string): string {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}

/**
 * A document's summary: the first plain-text sentence of its first prose paragraph.
 * Headings, code blocks (fenced and indented), raw html, tables and blockquotes are
 * skipped, the spec boilerplate paragraph ("Part of the talky v0 contract. …") is
 * skipped so every spec page gets its own summary, and a rule list falls through to
 * its first rule description (minus the rule id).
 */
function docSummary(source: string, slug: string): string {
  const clean = (block: string) => block.replace(/\s+/g, ' ').replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[`*_]/g, '').trim();
  for (const raw of source.split(/\r?\n\s*\r?\n/)) {
    const block = raw.trim();
    if (!block) continue;
    if (/^ {4}|\t/.test(raw)) continue;
    if (/^(#|```|<|\||>)/.test(block)) continue;
    let text = clean(block);
    const lines = block.split('\n');
    if (lines.length > 1 && lines.every(line => /^[A-Za-z][A-Za-z-]*:\s/.test(line))) continue; // RFC-style metadata block (Status/Target/Baseline)
    if (/^Part of the talky v0 contract(?:\s*\([^)]*\))?\./.test(text)) continue;
    if (slug !== 'overview' && /^TalkyAI: the walkie-talkie for coding agents\./.test(text)) continue;
    if (/^[-*]\s/.test(block) || /^\d+\.\s/.test(block)) {
      text = text.replace(/^[-*]\s*/, '').replace(/^[A-Z]+-\d+\.\s*/, '');
      if (!text) continue;
    }
    const sentence = (/^.*?[.!?](?=\s|$)/.exec(text)?.[0] ?? text).trim();
    if (sentence) return sentence;
  }
  return '';
}

/** One document's heading ids, in order: a slug of the title, numbered when it repeats. */
function headingIds(): (text: string) => { title: string; id: string } {
  const ids = new Map<string, number>();
  return text => {
    const title = text.replace(/[`*_]/g, '');
    const base = title.toLowerCase().replace(/[^a-z0-9\s-]/g, '').trim().replace(/\s+/g, '-') || 'section';
    const count = ids.get(base) ?? 0;
    ids.set(base, count + 1);
    return { title, id: count ? `${base}-${count}` : base };
  };
}

/** A fence's language as highlight.js names it: the measured aliases first, then any hljs language. */
const LANGUAGE_ALIASES: Record<string, string> = { sh: 'bash', shell: 'bash', ts: 'typescript', js: 'javascript', text: '', plaintext: '', txt: '' };
function codeLanguage(lang = ''): string {
  const name = lang.trim().split(/\s+/)[0]?.toLowerCase() ?? '';
  if (name in LANGUAGE_ALIASES) return LANGUAGE_ALIASES[name]!;
  return name && hljs.getLanguage(name) ? name : '';
}

export const DOC_LIST: DocEntry[] = DOC_SPECS.map(spec => ({
  slug: spec.slug,
  title: spec.title,
  href: `/docs/${spec.slug}/`,
  summary: docSummary(readFileSync(resolve(SRC_ROOT, spec.sourcePath), 'utf8'), spec.slug),
  sourcePath: spec.sourcePath,
  group: spec.group,
}));

export const DOC_GROUPS: DocGroup[] = ['Guides', 'Specification (v0)'].map(label => ({ label, items: DOC_LIST.filter(entry => entry.group === label) }));

export function renderDocsNavigation(path: string): string {
  const overview = '<m-drawer-item href="/docs/" value="/docs/">Documentation</m-drawer-item>';
  const items = DOC_GROUPS.map(({ label, items }) =>
    `<m-drawer-item type="section">${escapeHtml(label)}</m-drawer-item>`
    + items.map(({ href, title }) => `<m-drawer-item href="${escapeHtml(href)}" value="${escapeHtml(href)}">${escapeHtml(title)}</m-drawer-item>`).join('')
  ).join('');
  return renderElement('m-drawer', { class: 'docs-drawer', open: true, dense: true, value: path, 'aria-label': 'Documentation' }, overview + items);
}

export function renderDoc(slug: string): RenderedDoc | null {
  const index = DOC_LIST.findIndex(entry => entry.slug === slug);
  if (index === -1) return null;
  const entry = DOC_LIST[index]!;
  const source = readFileSync(resolve(SRC_ROOT, entry.sourcePath), 'utf8');
  const fallbackTableLabel = escapeHtml(entry.title);
  let tableLabel = fallbackTableLabel;
  const toc: { title: string; id: string }[] = [];
  const headingId = headingIds();
  const parser = new Marked();
  parser.use({
    renderer: {
      code(token: Tokens.Code) {
        const rawLang = (token.lang ?? '').trim().split(/\s+/)[0]?.toLowerCase() ?? '';
        const language = codeLanguage(token.lang);
        const body = language ? hljs.highlight(token.text, { language }).value : escapeHtml(token.text);
        const label = rawLang || 'text';
        return `<div class="code-block"><div class="code-block__bar"><span class="code-block__lang">${escapeHtml(label)}</span><m-button variant="text" size="xs" class="code-copy">Copy</m-button></div><pre tabindex="0" role="group" aria-label="${escapeHtml(label)} code"><code class="hljs${language ? ` language-${language}` : ''}">${body}</code></pre></div>\n`;
      },
      heading(this: { parser: { parseInline: (tokens: Tokens.Generic[]) => string } }, token: Tokens.Heading) {
        const { title, id } = headingId(token.text);
        if (token.depth === 2) toc.push({ title, id });
        const heading = this.parser.parseInline(token.tokens);
        // Keep escaped text from the rendered heading when dropping its inline markup.
        tableLabel = heading.replace(/<[^>]*>/g, '').trim().replaceAll('"', '&quot;') || fallbackTableLabel;
        return `<h${token.depth} id="${id}">${heading}</h${token.depth}>\n`;
      },
      link(this: { parser: { parseInline: (tokens: Tokens.Generic[]) => string } }, token: Tokens.Link) {
        const href = token.href;
        // Unsafe protocols are stripped: the link's text stays, the href goes.
        if (/^\s*(javascript|data|vbscript):/i.test(href)) return this.parser.parseInline(token.tokens);
        // A relative link to a markdown file of the source tree becomes that document's page.
        const local = /^([^#?]*\.md)(#.*)?$/.exec(href);
        if (local && !/^[a-z][a-z0-9+.-]*:/i.test(href) && !href.startsWith('/')) {
          const target = posix.normalize(posix.join(posix.dirname(entry.sourcePath), local[1]!));
          const fragment = local[2] ?? '';
          const targetSlug = slugBySource.get(target);
          if (targetSlug) {
            const mapped = `/docs/${targetSlug}/${fragment}`;
            return `<a href="${escapeHtml(mapped)}"${token.title ? ` title="${escapeHtml(token.title)}"` : ''}>${this.parser.parseInline(token.tokens)}</a>`;
          }
          // A source-tree markdown file with no docs page (e.g. spec/evidence/…) links
          // to its file in the public repository, so no relative .md href remains.
          const external = `https://github.com/floor/talkyai/blob/main/${target}${fragment}`;
          return `<a href="${escapeHtml(external)}" target="_blank" rel="noopener noreferrer"${token.title ? ` title="${escapeHtml(token.title)}"` : ''}>${this.parser.parseInline(token.tokens)}</a>`;
        }
        return `<a href="${escapeHtml(href)}"${token.title ? ` title="${escapeHtml(token.title)}"` : ''}>${this.parser.parseInline(token.tokens)}</a>`;
      },
      table(this: { parser: { parseInline: (tokens: Tokens.Generic[]) => string } }, token: Tokens.Table) {
        const align = (value: 'center' | 'left' | 'right' | null) => (value ? ` style="text-align:${value}"` : '');
        const cell = (item: Tokens.TableCell, tag: 'th' | 'td') => `<${tag}${tag === 'th' ? ' scope="col"' : ''}${align(item.align)}>${this.parser.parseInline(item.tokens)}</${tag}>`;
        const head = `<tr>${token.header.map(item => cell(item, 'th')).join('')}</tr>`;
        const body = token.rows.map(row => `<tr>${row.map(item => cell(item, 'td')).join('')}</tr>`).join('');
        const idColumn = /^id$/i.test(token.header[0]?.text.trim() ?? '');
        return `<div class="md-table" tabindex="0" role="region" aria-label="${tableLabel}"><table${idColumn ? ' class="md-table__ids"' : ''}><thead>${head}</thead><tbody>${body}</tbody></table></div>\n`;
      },
    },
  });
  const html = parser.parse(source) as string;
  return {
    slug: entry.slug,
    title: entry.title,
    href: entry.href,
    summary: entry.summary,
    description: entry.summary,
    sourcePath: entry.sourcePath,
    html,
    toc,
    prev: index > 0 ? DOC_LIST[index - 1]! : null,
    next: index < DOC_LIST.length - 1 ? DOC_LIST[index + 1]! : null,
  };
}
