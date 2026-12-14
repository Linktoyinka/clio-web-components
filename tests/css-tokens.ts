import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');

export function readSource(relative: string): string {
  return readFileSync(resolve(root, relative), 'utf8');
}

function stripComments(css: string): string {
  return css.replace(/\/\*[\s\S]*?\*\//g, '');
}

/** Custom properties declared in the first `:root { ... }` block of a stylesheet. */
export function rootTokens(css: string): Map<string, string> {
  const clean = stripComments(css);
  const start = clean.indexOf(':root {');
  if (start === -1) throw new Error('No :root block');
  let depth = 0;
  let end = start;
  for (let i = clean.indexOf('{', start); i < clean.length; i++) {
    if (clean[i] === '{') depth++;
    if (clean[i] === '}' && --depth === 0) {
      end = i;
      break;
    }
  }
  const body = clean.slice(clean.indexOf('{', start) + 1, end);
  const tokens = new Map<string, string>();
  for (const match of body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
    tokens.set(match[1]!, match[2]!.replace(/\s+/g, ' ').trim());
  }
  return tokens;
}

/** Follows var(--x) chains to a literal value. */
export function resolveToken(
  tokens: Map<string, string>,
  name: string,
  seen = new Set<string>(),
): string {
  if (seen.has(name)) throw new Error(`Circular token reference at ${name}`);
  seen.add(name);
  const value = tokens.get(name);
  if (value === undefined) throw new Error(`Unknown token ${name}`);
  const single = /^var\((--[\w-]+)\)$/.exec(value);
  return single ? resolveToken(tokens, single[1]!, seen) : value;
}

/** Every var(--clio-*) referenced anywhere in a stylesheet. */
export function referencedTokens(css: string): string[] {
  return [...stripComments(css).matchAll(/var\((--clio-[\w-]+)/g)].map((m) => m[1]!);
}

function channel(c: number): number {
  const s = c / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

function luminance(hex: string): number {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) throw new Error(`Expected #rrggbb, got ${hex}`);
  const n = parseInt(m[1]!, 16);
  return (
    0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255)
  );
}

/** WCAG 2.x contrast ratio between two #rrggbb colours. */
export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}
