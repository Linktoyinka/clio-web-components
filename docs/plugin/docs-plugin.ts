import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Plugin } from 'vite';
import { colourTables, spacingTable, typeTable } from './foundations.ts';

/**
 * Build-time helpers for the docs pages, so every page ships as plain HTML:
 *
 *   <!--#header-->, <!--#nav-->, <!--#footer-->   shared page shell
 *   <code-block lang="erb">...</code-block>       escaped, dedented code
 *   <example-block>...</example-block>            live markup plus its source
 *   <code-file src="src/x.tsx" lang="tsx">        a source file, shown as-is
 *   <api-table tag="clio-button"></api-table>     tables from custom-elements.json
 */

const root = resolve(import.meta.dirname, '../..');

interface NavItem {
  href: string;
  label: string;
}
const nav: { title?: string; items: NavItem[] }[] = [
  {
    items: [
      { href: '/', label: 'Overview' },
      { href: '/example.html', label: 'Matters example' },
      { href: '/foundations.html', label: 'Foundations' },
    ],
  },
  {
    title: 'Components',
    items: [
      { href: '/components/button.html', label: 'Button' },
      { href: '/components/text-field.html', label: 'Text field' },
      { href: '/components/select.html', label: 'Select' },
      { href: '/components/dialog.html', label: 'Dialog' },
      { href: '/components/toast.html', label: 'Toast' },
      { href: '/components/data-table.html', label: 'Data table' },
    ],
  },
  {
    title: 'Use it in your stack',
    items: [
      { href: '/rails.html', label: 'Rails (ERB)' },
      { href: '/react.html', label: 'React' },
    ],
  },
];

export const escapeHtml = (s: string): string =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Inline `code` and escaping for manifest descriptions. */
const prose = (s = ''): string =>
  escapeHtml(s.replace(/\s+/g, ' ').trim()).replace(/`([^`]+)`/g, '<code>$1</code>');

function dedent(src: string): string {
  const lines = src
    .replace(/^\s*\n/, '')
    .replace(/\s+$/, '')
    .split('\n');
  const indent = Math.min(...lines.filter((l) => l.trim()).map((l) => /^ */.exec(l)![0].length));
  return lines.map((l) => l.slice(indent)).join('\n');
}

function codeBlock(code: string, lang: string, label?: string): string {
  const caption = label ? `<p class="code-label">${escapeHtml(label)}</p>` : '';
  return `<figure class="code">${caption}<pre tabindex="0" aria-label="${escapeHtml(label ?? `${lang} code`)}"><code data-lang="${lang}">${escapeHtml(dedent(code))}</code></pre></figure>`;
}

function header(): string {
  return `
  <a href="#main" class="skip">Skip to content</a>
  <header class="site-header">
    <div class="site-header-inner">
      <a href="/" class="brand">
        <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
          <rect x="1" y="1" width="20" height="20" rx="5" fill="var(--clio-color-primary)" />
          <path d="M7 8.5 4.5 11 7 13.5M15 8.5l2.5 2.5-2.5 2.5M12.2 7.5l-2.4 7" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
        <span>Clio Web Components</span>
      </a>
      <a href="/example.html" class="header-cta">Matters example</a>
      <button type="button" class="menu-button" aria-expanded="false" aria-controls="site-nav">
        <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M3.5 6h13M3.5 10h13M3.5 14h13" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>
        <span>Menu</span>
      </button>
    </div>
  </header>`;
}

function navHtml(path: string): string {
  const current = path === '/index.html' ? '/' : path;
  const groups = nav
    .map(
      (g) => `
      <div class="nav-group">
        ${g.title ? `<p class="nav-title">${g.title}</p>` : ''}
        <ul>${g.items
          .map(
            (i) =>
              `<li><a href="${i.href}"${i.href === current ? ' aria-current="page"' : ''}>${i.label}</a></li>`,
          )
          .join('')}</ul>
      </div>`,
    )
    .join('');
  return `<nav id="site-nav" class="site-nav" aria-label="Documentation">${groups}</nav>`;
}

const footer = `
  <footer class="site-footer">
    <p>Concept by Abdullahi Afolabi. Not affiliated with Clio.</p>
  </footer>`;

interface Member {
  kind: string;
  name: string;
  privacy?: string;
  static?: boolean;
  readonly?: boolean;
  type?: { text: string };
  default?: string;
  description?: string;
  attribute?: string;
  parameters?: { name: string; optional?: boolean; type?: { text: string } }[];
}
interface Declaration {
  tagName?: string;
  description?: string;
  attributes?: Member[] & { fieldName?: string }[];
  members?: Member[];
  events?: { name: string; description?: string }[];
  slots?: { name: string; description?: string }[];
  cssParts?: { name: string; description?: string }[];
  cssProperties?: { name: string; description?: string; default?: string }[];
}

function declarations(): Declaration[] {
  const manifest = JSON.parse(readFileSync(resolve(root, 'custom-elements.json'), 'utf8')) as {
    modules: { declarations?: Declaration[] }[];
  };
  return manifest.modules.flatMap((m) => m.declarations ?? []);
}

function table(caption: string, head: string[], rows: string[][]): string {
  if (!rows.length) return '';
  return `
  <h3 class="api-title">${caption}</h3>
  <div class="api-scroll" tabindex="0" role="region" aria-label="${caption}">
    <table class="api">
      <thead><tr>${head.map((h) => `<th scope="col">${h}</th>`).join('')}</tr></thead>
      <tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody>
    </table>
  </div>`;
}

const code = (s?: string) => (s ? `<code>${escapeHtml(s)}</code>` : '');

function apiTables(tag: string): string {
  const d = declarations().find((x) => x.tagName === tag);
  if (!d) throw new Error(`No manifest entry for ${tag}`);
  const attributes = (d.attributes ?? []) as (Member & { fieldName?: string })[];
  const attrFields = new Set(attributes.map((a) => a.fieldName));
  const fields = (d.members ?? []).filter(
    (m) => m.kind === 'field' && !m.static && !m.privacy && !attrFields.has(m.name),
  );
  const methods = (d.members ?? []).filter((m) => m.kind === 'method' && !m.static && !m.privacy);
  const isCallback = (n: string) => /Callback$/.test(n);

  return [
    table(
      'Attributes',
      ['Attribute', 'Property', 'Type', 'Default', 'Description'],
      attributes.map((a) => [
        code(a.name),
        code(a.fieldName),
        code(a.type?.text),
        code(a.default),
        prose(a.description),
      ]),
    ),
    table(
      'Properties',
      ['Property', 'Type', 'Description'],
      fields.map((f) => [code(f.name), code(f.type?.text), prose(f.description)]),
    ),
    table(
      'Methods',
      ['Method', 'Description'],
      methods
        .filter((m) => !isCallback(m.name))
        .map((m) => [
          code(
            `${m.name}(${(m.parameters ?? []).map((p) => `${p.name}${p.optional ? '?' : ''}: ${p.type?.text ?? 'unknown'}`).join(', ')})`,
          ),
          prose(m.description),
        ]),
    ),
    table(
      'Events',
      ['Event', 'Description'],
      (d.events ?? []).map((e) => [code(e.name), prose(e.description)]),
    ),
    table(
      'Slots',
      ['Slot', 'Description'],
      (d.slots ?? []).map((s) => [s.name ? code(s.name) : '(default)', prose(s.description)]),
    ),
    table(
      'CSS parts',
      ['Part', 'Description'],
      (d.cssParts ?? []).map((p) => [code(`::part(${p.name})`), prose(p.description)]),
    ),
    table(
      'CSS custom properties',
      ['Property', 'Description'],
      (d.cssProperties ?? []).map((p) => [code(p.name), prose(p.description)]),
    ),
  ].join('');
}

export function docsPlugin(): Plugin {
  return {
    name: 'clio-docs',
    transformIndexHtml: {
      order: 'pre',
      handler(html, ctx) {
        return html
          .replace('<!--#header-->', header())
          .replace('<!--#nav-->', navHtml(ctx.path))
          .replace('<!--#footer-->', footer)
          .replace('<!--#colours-->', () => colourTables())
          .replace('<!--#type-scale-->', () => typeTable())
          .replace('<!--#spacing-->', () => spacingTable())
          .replace(
            /<example-block(?: label="([^"]*)")?>([\s\S]*?)<\/example-block>/g,
            (_m, label: string | undefined, body: string) =>
              `<div class="example"><div class="example-preview">${body}</div>${codeBlock(body, 'html', label ?? 'HTML')}</div>`,
          )
          .replace(
            /<code-block lang="([\w-]+)"(?: label="([^"]*)")?>([\s\S]*?)<\/code-block>/g,
            (_m, lang: string, label: string | undefined, body: string) =>
              codeBlock(body, lang, label),
          )
          .replace(
            /<code-file src="([^"]+)" lang="([\w-]+)"(?: label="([^"]*)")?><\/code-file>/g,
            (_m, src: string, lang: string, label: string | undefined) =>
              codeBlock(readFileSync(resolve(root, 'docs', src), 'utf8'), lang, label ?? src),
          )
          .replace(/<api-table tag="([\w-]+)"><\/api-table>/g, (_m, tag: string) => apiTables(tag));
      },
    },
  };
}
