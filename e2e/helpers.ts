import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';

export const pages = [
  '/',
  '/example.html',
  '/foundations.html',
  '/components/button.html',
  '/components/text-field.html',
  '/components/select.html',
  '/components/dialog.html',
  '/components/toast.html',
  '/components/data-table.html',
  '/rails.html',
  '/react.html',
];

/** Opens a page, fails on console errors, and waits until every clio-* element is defined. */
export async function open(page: Page, path: string): Promise<string[]> {
  const errors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(path);
  await page.waitForFunction(() =>
    [...document.querySelectorAll('*')]
      .filter((el) => el.localName.startsWith('clio-'))
      .every((el) => customElements.get(el.localName)),
  );
  await page.evaluate(() => document.fonts.ready);
  return errors;
}

export async function expectNoAxeViolations(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
    .analyze();
  const summary = results.violations.map(
    (v) => `${v.id}: ${v.help}\n  ${v.nodes.map((n) => n.target.join(' ')).join('\n  ')}`,
  );
  expect(summary, summary.join('\n')).toEqual([]);
}
