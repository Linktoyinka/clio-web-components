import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { fixture, settle } from '../../../tests/fixture';
import { matters, type Matter } from '../../../tests/matters';
import './index';
import type { ClioDataTable, DataTableColumn } from './data-table';

const columns: DataTableColumn<Matter>[] = [
  { key: 'number', label: 'Matter', sortable: true, href: (r) => `/matters/${r.id}` },
  { key: 'client', label: 'Client', sortable: true },
  { key: 'status', label: 'Status' },
  { key: 'opened', label: 'Open date', sortable: true, type: 'date' },
  {
    key: 'unbilled',
    label: 'Unbilled',
    sortable: true,
    type: 'number',
    format: (v) => (v == null ? '' : `$${Number(v).toFixed(2)}`),
  },
];

async function table(attrs = 'selectable') {
  const { el } = await fixture<ClioDataTable<Matter>>(
    `<clio-data-table label="Matters" ${attrs}></clio-data-table>`,
  );
  el.columns = columns;
  el.rows = matters;
  await el.updateComplete;
  return el;
}

const firstColumn = () =>
  [...document.querySelector('clio-data-table')!.shadowRoot!.querySelectorAll('tbody tr')].map(
    (tr) => tr.querySelectorAll('td')[1]?.textContent?.trim(),
  );

describe('<clio-data-table>', () => {
  it('renders a real table named by its label, with column headers', async () => {
    await table('');
    await expect.element(page.getByRole('table', { name: 'Matters' })).toBeVisible();
    expect(
      page
        .getByRole('columnheader')
        .all()
        .map((h) => h.element().textContent?.trim()),
    ).toEqual(['Matter', 'Client', 'Status', 'Open date', 'Unbilled']);
    await expect
      .element(page.getByRole('link', { name: '00142-Henderson' }))
      .toHaveAttribute('href', '/matters/142');
    await expect.element(page.getByRole('cell', { name: '$2240.50' })).toBeVisible();
  });

  it('sorts on header click and sets aria-sort', async () => {
    const el = await table('');
    const header = page.getByRole('columnheader', { name: 'Open date' });
    await userEvent.click(page.getByRole('button', { name: 'Open date' }));
    await expect.element(header).toHaveAttribute('aria-sort', 'ascending');
    expect(el.sortedRows.map((r) => r.id)).toEqual([98, 142, 157, 163]);
    await userEvent.click(page.getByRole('button', { name: 'Open date' }));
    await expect.element(header).toHaveAttribute('aria-sort', 'descending');
    expect(el.sortedRows.map((r) => r.id)).toEqual([163, 157, 142, 98]);
    // Only the active column carries aria-sort.
    await expect
      .element(page.getByRole('columnheader', { name: 'Client' }))
      .not.toHaveAttribute('aria-sort');
  });

  it('sorts numbers numerically and keeps blanks last both ways', async () => {
    const el = await table('');
    el.sortBy('unbilled', 'ascending');
    await el.updateComplete;
    expect(el.sortedRows.map((r) => r.unbilled)).toEqual([615, 2240.5, 12980, null]);
    el.sortBy('unbilled', 'descending');
    expect(el.sortedRows.map((r) => r.unbilled)).toEqual([12980, 2240.5, 615, null]);
  });

  it('is keyboard operable: Enter on a sort button', async () => {
    const el = await table('');
    page.getByRole('button', { name: 'Client' }).element().focus();
    await userEvent.keyboard('{Enter}');
    await el.updateComplete;
    expect(el.sortKey).toBe('client');
    expect(firstColumn()[0]).toBe('Josée Tremblay');
  });

  it('fires a cancelable clio-sort; cancelling leaves the order alone', async () => {
    const el = await table('');
    const onSort = vi.fn((e: Event) => e.preventDefault());
    el.addEventListener('clio-sort', onSort);
    await userEvent.click(page.getByRole('button', { name: 'Matter' }));
    expect((onSort.mock.calls[0]![0] as CustomEvent).detail).toEqual({
      key: 'number',
      direction: 'ascending',
    });
    expect(el.sortKey).toBe('');
  });

  it('manual-sort updates the header but keeps the given row order (server sorting)', async () => {
    const el = await table('manual-sort');
    await userEvent.click(page.getByRole('button', { name: 'Client' }));
    await expect
      .element(page.getByRole('columnheader', { name: 'Client' }))
      .toHaveAttribute('aria-sort', 'ascending');
    expect(el.sortedRows.map((r) => r.id)).toEqual(matters.map((m) => m.id));
  });

  it('selects rows with labelled checkboxes and reports the ids', async () => {
    const el = await table();
    const onChange = vi.fn();
    el.addEventListener(
      'clio-selection-change',
      (e) => void onChange((e as CustomEvent<unknown>).detail),
    );
    await userEvent.click(page.getByRole('checkbox', { name: 'Select 00157-Okafor' }));
    expect(onChange).toHaveBeenLastCalledWith({ selected: ['157'] });
    expect(el.selectedRows.map((r) => r.number)).toEqual(['00157-Okafor']);
    const all = page
      .getByRole('checkbox', { name: 'Select all rows' })
      .element() as HTMLInputElement;
    await settle();
    expect(all.indeterminate).toBe(true);
    expect(all.checked).toBe(false);
  });

  it('select-all selects every row, then clears', async () => {
    const el = await table();
    const all = page.getByRole('checkbox', { name: 'Select all rows' });
    await userEvent.click(all);
    expect(el.selected).toEqual(['142', '157', '98', '163']);
    await expect.element(all).toBeChecked();
    await expect
      .element(page.getByRole('checkbox', { name: 'Select 00098-Tremblay' }))
      .toBeChecked();
    await userEvent.click(all);
    expect(el.selected).toEqual([]);
  });

  it('toggles a row checkbox with Space', async () => {
    const el = await table();
    page.getByRole('checkbox', { name: 'Select 00142-Henderson' }).element().focus();
    await userEvent.keyboard(' ');
    expect(el.selected).toEqual(['142']);
  });

  it('drops selections for rows that disappear (filtering)', async () => {
    const el = await table();
    el.selected = ['142', '157'];
    await el.updateComplete;
    const onChange = vi.fn();
    el.addEventListener(
      'clio-selection-change',
      (e) => void onChange((e as CustomEvent<unknown>).detail),
    );
    el.rows = matters.filter((m) => m.id !== 157);
    await el.updateComplete;
    expect(el.selected).toEqual(['142']);
    expect(onChange).toHaveBeenCalledWith({ selected: ['142'] });
  });

  it('shows an empty state, with a slot for custom content', async () => {
    const { el } = await fixture<ClioDataTable>(
      '<clio-data-table label="Matters" empty-label="No matters match these filters"></clio-data-table>',
    );
    el.columns = columns as unknown as DataTableColumn[];
    await el.updateComplete;
    await expect
      .element(page.getByRole('cell', { name: 'No matters match these filters' }))
      .toBeVisible();
    el.insertAdjacentHTML(
      'beforeend',
      '<p slot="empty">Nothing yet. <a href="/matters/new">Create a matter</a></p>',
    );
    await expect.element(page.getByRole('link', { name: 'Create a matter' })).toBeVisible();
  });

  it('loading: aria-busy, skeleton rows hidden from assistive tech, and a status message', async () => {
    const { el } = await fixture<ClioDataTable>(
      '<clio-data-table label="Matters" loading></clio-data-table>',
    );
    el.columns = columns as unknown as DataTableColumn[];
    await el.updateComplete;
    await expect
      .element(page.getByRole('table', { name: 'Matters' }))
      .toHaveAttribute('aria-busy', 'true');
    expect(el.shadowRoot!.querySelectorAll('tr.skeleton[aria-hidden="true"]')).toHaveLength(5);
    await expect.element(page.getByRole('status')).toHaveTextContent('Loading');
    el.rows = matters;
    el.loading = false;
    await el.updateComplete;
    await expect
      .element(page.getByRole('table', { name: 'Matters' }))
      .not.toHaveAttribute('aria-busy');
    expect(el.shadowRoot!.querySelectorAll('tbody tr')).toHaveLength(4);
  });

  it('accepts columns and rows as JSON attributes (server templates)', async () => {
    const rows = JSON.stringify(matters.map(({ id, number, client }) => ({ id, number, client })));
    const cols = JSON.stringify([
      { key: 'number', label: 'Matter', sortable: true },
      { key: 'client', label: 'Client' },
    ]);
    await fixture(
      `<clio-data-table label="Matters" columns='${cols}' rows='${rows}' sort-key="number" sort-direction="descending"></clio-data-table>`,
    );
    await expect
      .element(page.getByRole('columnheader', { name: 'Matter' }))
      .toHaveAttribute('aria-sort', 'descending');
    expect(firstColumn().length).toBe(4);
  });

  it('render() can return DOM nodes', async () => {
    const el = await table('');
    el.columns = [
      ...columns,
      {
        key: 'status',
        label: 'Status badge',
        render: (r) => Object.assign(document.createElement('strong'), { textContent: r.status }),
      },
    ];
    await el.updateComplete;
    expect(el.shadowRoot!.querySelectorAll('td strong')).toHaveLength(4);
  });
});
