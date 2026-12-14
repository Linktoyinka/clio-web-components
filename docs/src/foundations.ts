// The token tables are rendered at build time (docs/plugin/foundations.ts);
// this script only drives the live theme preview.
import './shell';
import '../../src/components/button/index';
import '../../src/components/text-field/index';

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

wireThemePreview();
