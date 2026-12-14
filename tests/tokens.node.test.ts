import { describe, expect, it } from 'vitest';
import { contrast, readSource, referencedTokens, resolveToken, rootTokens } from './css-tokens';

const tokensCss = readSource('src/tokens/tokens.css');
const tailwindCss = readSource('src/tokens/tailwind.css');
const tokens = rootTokens(tokensCss);
const color = (name: string) => resolveToken(tokens, `--clio-color-${name}`);

describe('design tokens', () => {
  it('uses Clio blue #1A56FF as the primary colour', () => {
    expect(color('primary').toLowerCase()).toBe('#1a56ff');
  });

  it.each([
    ['colour', '--clio-color-'],
    ['type scale', '--clio-font-size-'],
    ['line height', '--clio-line-height-'],
    ['spacing', '--clio-space-'],
    ['radius', '--clio-radius-'],
    ['focus ring', '--clio-focus-ring'],
    ['elevation', '--clio-elevation-'],
  ])('defines a %s group', (_label, prefix) => {
    expect([...tokens.keys()].some((k) => k.startsWith(prefix))).toBe(true);
  });

  it('gives every font size a matching line height', () => {
    const sizes = [...tokens.keys()].filter((k) => k.startsWith('--clio-font-size-'));
    for (const size of sizes) {
      expect(tokens.has(size.replace('font-size', 'line-height')), size).toBe(true);
    }
  });

  it('uses 8px radius for controls, as on clio.com', () => {
    expect(tokens.get('--clio-radius-md')).toBe('8px');
  });

  it('keeps controls at least 40px tall for touch', () => {
    expect(parseFloat(tokens.get('--clio-control-height-md')!) * 16).toBeGreaterThanOrEqual(40);
  });

  it('keeps spacing on a 4px grid', () => {
    for (const [name, value] of tokens) {
      if (!name.startsWith('--clio-space-')) continue;
      const px = parseFloat(value) * 16;
      expect(px % 4, name).toBe(0);
    }
  });

  it('resolves every var() reference to a defined token', () => {
    for (const ref of referencedTokens(tokensCss)) {
      expect(tokens.has(ref), ref).toBe(true);
    }
  });

  it('keeps semantic tokens off raw values for colour', () => {
    for (const [name, value] of tokens) {
      if (!name.startsWith('--clio-color-') || name === '--clio-color-backdrop') continue;
      expect(value, name).toMatch(/^var\(--clio-palette-/);
    }
  });
});

describe('colour contrast (WCAG 2.2 AA)', () => {
  const text = 4.5;
  const ui = 3;

  it.each([
    ['text', 'surface', text],
    ['text', 'surface-sunken', text],
    ['text-muted', 'surface', text],
    ['text-muted', 'surface-sunken', text],
    ['text-muted', 'surface-selected', text],
    ['text-link', 'surface', text],
    ['text-danger', 'surface', text],
    ['text-danger', 'danger-subtle', text],
    ['text-success', 'success-subtle', text],
    ['text-warning', 'warning-subtle', text],
    ['on-primary', 'primary', text],
    ['on-primary', 'primary-hover', text],
    ['on-primary', 'primary-active', text],
    ['on-danger', 'danger', text],
    ['on-danger', 'danger-hover', text],
    ['on-disabled', 'disabled', text],
    ['primary', 'surface-selected', text],
    ['border-control', 'surface', ui],
  ])('%s on %s', (fg, bg, min) => {
    expect(contrast(color(fg), color(bg))).toBeGreaterThanOrEqual(min);
  });

  it('focus ring is visible against the surface', () => {
    const ring = resolveToken(tokens, '--clio-focus-ring-color');
    expect(contrast(ring, color('surface'))).toBeGreaterThanOrEqual(ui);
  });
});

describe('Tailwind theme mapping', () => {
  it('only references tokens that exist', () => {
    const refs = referencedTokens(tailwindCss);
    expect(refs.length).toBeGreaterThan(40);
    for (const ref of refs) {
      expect(tokens.has(ref), ref).toBe(true);
    }
  });

  it('maps every semantic colour token to a Tailwind colour', () => {
    const semantic = [...tokens.keys()].filter(
      (k) =>
        k.startsWith('--clio-color-') &&
        k !== '--clio-color-backdrop' &&
        k !== '--clio-color-disabled' &&
        k !== '--clio-color-on-disabled',
    );
    for (const name of semantic) {
      expect(tailwindCss, name).toContain(`var(${name})`);
    }
  });

  it('is an inline theme, so runtime token overrides restyle utilities', () => {
    expect(tailwindCss).toMatch(/@theme inline\s*\{/);
  });
});

describe('components', () => {
  it('only read tokens that tokens.css defines', async () => {
    const { readdirSync } = await import('node:fs');
    const files = readdirSync('src', { recursive: true, encoding: 'utf8' }).filter(
      (f) => f.endsWith('.ts') && !f.includes('.test.'),
    );
    // Component-scoped hooks (e.g. --clio-data-table-min-width) are optional
    // per-component settings with fallbacks, not global tokens.
    const components = readdirSync('src/components');
    const scoped = (ref: string) => components.some((c) => ref.startsWith(`--clio-${c}-`));
    const refs = files
      .flatMap((f) => referencedTokens(readSource(`src/${f}`)))
      .filter((ref) => !scoped(ref));
    expect(refs.length).toBeGreaterThan(30);
    for (const ref of refs) {
      expect(tokens.has(ref), ref).toBe(true);
    }
  });
});
