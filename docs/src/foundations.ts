import './fonts';
import './styles.css';

type Row = { token: string; label: string };

const colourGroups: { title: string; note: string; rows: Row[] }[] = [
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

const typeScale: { token: string; sample: string; weight: string }[] = [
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

const spaces = ['1', '2', '3', '4', '6', '8', '12', '16'];

const root = getComputedStyle(document.documentElement);
const read = (token: string) => root.getPropertyValue(token).trim();

function toHex(value: string): string {
  const probe = document.createElement('span');
  probe.style.color = value;
  document.body.append(probe);
  const rgb = getComputedStyle(probe)
    .color.match(/\d+(\.\d+)?/g)
    ?.map(Number) ?? [0, 0, 0];
  probe.remove();
  return `#${rgb
    .slice(0, 3)
    .map((n) => Math.round(n).toString(16).padStart(2, '0'))
    .join('')}`;
}

function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  const ch = (c: number) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * ch((n >> 16) & 255) + 0.7152 * ch((n >> 8) & 255) + 0.0722 * ch(n & 255);
}

function ratio(a: string, b: string): string {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return ((hi + 0.05) / (lo + 0.05)).toFixed(2);
}

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function renderColours(): void {
  const host = document.getElementById('colour-groups');
  if (!host) return;
  host.replaceChildren();
  const white = toHex(read('--clio-color-surface'));
  for (const group of colourGroups) {
    const section = el('section', 'grid gap-3 md:grid-cols-[14rem_1fr] md:gap-8');
    const intro = el('div', '');
    intro.append(
      el('h3', 'text-base font-semibold', group.title),
      el('p', 'mt-1 text-sm text-text-muted', group.note),
    );
    const list = el('ul', 'divide-y divide-border border-y border-border');
    for (const row of group.rows) {
      const hex = toHex(read(row.token));
      const li = el(
        'li',
        'grid grid-cols-[2.5rem_1fr] items-center gap-x-4 py-2.5 sm:grid-cols-[2.5rem_1fr_6rem_4.5rem]',
      );
      const swatch = el('span', 'size-10 rounded-md border border-border-strong');
      swatch.style.background = `var(${row.token})`;
      swatch.setAttribute('aria-hidden', 'true');
      const name = el('span', 'min-w-0');
      name.append(
        el('span', 'block text-sm font-medium', row.label),
        el('code', 'block truncate text-xs text-text-muted', row.token),
      );
      const value = el(
        'code',
        'col-start-2 text-xs text-text-muted sm:col-start-auto',
        hex.toUpperCase(),
      );
      const contrast = el(
        'span',
        'col-start-2 text-xs tabular-nums text-text-muted sm:col-start-auto sm:text-right',
        `${ratio(hex, white)}:1`,
      );
      contrast.title = 'Contrast against the white surface';
      li.append(swatch, name, value, contrast);
      list.append(li);
    }
    section.append(intro, list);
    host.append(section);
  }
}

function renderType(): void {
  const host = document.getElementById('type-scale');
  if (!host) return;
  for (const step of typeScale) {
    const li = el('li', 'grid gap-1 py-4 md:grid-cols-[14rem_1fr] md:gap-8');
    const meta = el('div', 'text-xs text-text-muted');
    const size = Math.round(parseFloat(read(`--clio-font-size-${step.token}`)) * 16);
    const lh = Math.round(parseFloat(read(`--clio-line-height-${step.token}`)) * 16);
    meta.append(
      el('code', 'block text-text', `--clio-font-size-${step.token}`),
      el('span', '', `${size} / ${lh} px, ${step.weight}`),
    );
    const sample = el('p', 'min-w-0 break-words', step.sample);
    sample.style.fontSize = `var(--clio-font-size-${step.token})`;
    sample.style.lineHeight = `var(--clio-line-height-${step.token})`;
    sample.style.fontWeight = `var(--clio-font-weight-${step.weight})`;
    li.append(meta, sample);
    host.append(li);
  }
}

function renderSpacing(): void {
  const host = document.getElementById('spacing-scale');
  if (!host) return;
  for (const step of spaces) {
    const px = Math.round(parseFloat(read(`--clio-space-${step}`)) * 16);
    const li = el('li', 'grid grid-cols-[8.5rem_3rem_1fr] items-center gap-3 py-1.5 text-xs');
    const bar = el('span', 'h-3 rounded-sm bg-primary');
    bar.style.width = `var(--clio-space-${step})`;
    bar.setAttribute('aria-hidden', 'true');
    li.append(
      el('code', 'text-text', `--clio-space-${step}`),
      el('span', 'tabular-nums text-text-muted', `${px} px`),
      bar,
    );
    host.append(li);
  }
}

function wireThemePreview(): void {
  const input = document.querySelector<HTMLInputElement>('#brand-colour');
  const preview = document.querySelector<HTMLElement>('#theme-preview');
  const output = document.querySelector<HTMLOutputElement>('#brand-colour-value');
  const reset = document.querySelector<HTMLButtonElement>('#brand-colour-reset');
  if (!input || !preview || !output || !reset) return;
  const fallback = input.value;
  const apply = (hex: string) => {
    preview.style.setProperty('--clio-color-primary', hex);
    preview.style.setProperty('--clio-color-primary-hover', hex);
    preview.style.setProperty('--clio-focus-ring-color', hex);
    const r = Number(ratio(hex, '#ffffff'));
    output.textContent = `${hex.toUpperCase()}, ${r.toFixed(2)}:1 with white text${r < 4.5 ? ', below AA' : ''}`;
  };
  input.addEventListener('input', () => apply(input.value));
  reset.addEventListener('click', () => {
    input.value = fallback;
    apply(fallback);
  });
  apply(fallback);
}

renderColours();
renderType();
renderSpacing();
wireThemePreview();
