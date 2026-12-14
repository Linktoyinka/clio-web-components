import { contrast, readSource, resolveToken, rootTokens } from '../../tests/css-tokens.ts';

/**
 * Renders the Foundations token tables as static HTML from tokens.css, so the
 * page paints complete (no layout shift) and always matches the source.
 */

const esc = (s: string): string =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

type Row = { token: string; label: string };

export const colourGroups: { title: string; note: string; rows: Row[] }[] = [
  {
    title: 'Actions',
    note: 'Primary is the blue from clio.com. Danger is for destructive actions only, such as closing a matter.',
    rows: [
      { token: '--clio-color-primary', label: 'Primary' },
      { token: '--clio-color-primary-hover', label: 'Primary hover' },
      { token: '--clio-color-primary-active', label: 'Primary pressed' },
      { token: '--clio-color-primary-subtle', label: 'Primary subtle' },
      { token: '--clio-color-danger', label: 'Danger' },
      { token: '--clio-color-danger-subtle', label: 'Danger subtle' },
    ],
  },
  {
    title: 'Text',
    note: 'Muted text still clears 4.5:1 on every surface, so hints and table metadata stay readable.',
    rows: [
      { token: '--clio-color-text', label: 'Text' },
      { token: '--clio-color-text-muted', label: 'Muted' },
      { token: '--clio-color-text-link', label: 'Link' },
      { token: '--clio-color-text-danger', label: 'Error' },
      { token: '--clio-color-text-success', label: 'Success' },
      { token: '--clio-color-text-warning', label: 'Warning' },
    ],
  },
  {
    title: 'Surfaces and borders',
    note: 'Control borders meet 3:1 against white; decorative dividers do not need to.',
    rows: [
      { token: '--clio-color-surface', label: 'Surface' },
      { token: '--clio-color-surface-sunken', label: 'Sunken' },
      { token: '--clio-color-surface-selected', label: 'Selected row' },
      { token: '--clio-color-border', label: 'Divider' },
      { token: '--clio-color-border-strong', label: 'Border' },
      { token: '--clio-color-border-control', label: 'Control border' },
    ],
  },
];

export const typeScale: { token: string; sample: string; weight: string }[] = [
  { token: '3xl', sample: 'Matters', weight: 'semibold' },
  { token: '2xl', sample: '00142-Henderson: Estate administration', weight: 'semibold' },
  { token: 'xl', sample: 'Notice to creditors', weight: 'semibold' },
  { token: 'lg', sample: 'Responsible attorney: Priya Raghunathan', weight: 'medium' },
  {
    token: 'md',
    sample: 'Probate application filed with the Court of King’s Bench on 3 March.',
    weight: 'regular',
  },
  {
    token: 'sm',
    sample: 'Opened 14 Feb 2026 · Wills and estates · 6.4 h unbilled',
    weight: 'regular',
  },
  { token: 'xs', sample: 'Last edited by M. Okafor, 11:42', weight: 'regular' },
];

export const spaces = ['1', '2', '3', '4', '6', '8', '12', '16'];

function tokens(): Map<string, string> {
  return rootTokens(readSource('src/tokens/tokens.css'));
}

export function colourTables(): string {
  const map = tokens();
  const white = resolveToken(map, '--clio-color-surface');
  return colourGroups
    .map((group) => {
      const rows = group.rows
        .map((row) => {
          const hex = resolveToken(map, row.token);
          return `<li class="grid grid-cols-[2.5rem_1fr] items-center gap-x-4 py-2.5 sm:grid-cols-[2.5rem_1fr_6rem_4.5rem]">
            <span class="size-10 rounded-md border border-border-strong" style="background:var(${row.token})" aria-hidden="true"></span>
            <span class="min-w-0"><span class="block text-sm font-medium">${esc(row.label)}</span><code class="block truncate text-xs text-text-muted">${row.token}</code></span>
            <code class="col-start-2 text-xs text-text-muted sm:col-start-auto">${hex.toUpperCase()}</code>
            <span class="col-start-2 text-xs tabular-nums text-text-muted sm:col-start-auto sm:text-right" title="Contrast against the white surface">${contrast(hex, white).toFixed(2)}:1</span>
          </li>`;
        })
        .join('');
      return `<section class="grid gap-3 md:grid-cols-[14rem_1fr] md:gap-8">
        <div><h3 class="text-base font-semibold">${esc(group.title)}</h3><p class="mt-1 text-sm text-text-muted">${esc(group.note)}</p></div>
        <ul class="divide-y divide-border border-y border-border">${rows}</ul>
      </section>`;
    })
    .join('');
}

export function typeTable(): string {
  const map = tokens();
  const px = (token: string) => Math.round(parseFloat(resolveToken(map, token)) * 16);
  return typeScale
    .map((step) => {
      const size = `--clio-font-size-${step.token}`;
      const line = `--clio-line-height-${step.token}`;
      return `<li class="grid gap-1 py-4 md:grid-cols-[14rem_1fr] md:gap-8">
        <div class="text-xs text-text-muted"><code class="block text-text">${size}</code><span>${px(size)} / ${px(line)} px, ${step.weight}</span></div>
        <p class="min-w-0 break-words" style="font-size:var(${size});line-height:var(${line});font-weight:var(--clio-font-weight-${step.weight})">${esc(step.sample)}</p>
      </li>`;
    })
    .join('');
}

export function spacingTable(): string {
  const map = tokens();
  return spaces
    .map((step) => {
      const token = `--clio-space-${step}`;
      const px = Math.round(parseFloat(resolveToken(map, token)) * 16);
      return `<li class="grid grid-cols-[8.5rem_3rem_1fr] items-center gap-3 py-1.5 text-xs">
        <code class="text-text">${token}</code><span class="tabular-nums text-text-muted">${px} px</span>
        <span class="h-3 rounded-sm bg-primary" style="width:var(${token})" aria-hidden="true"></span>
      </li>`;
    })
    .join('');
}
