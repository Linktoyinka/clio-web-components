import '../shell';
import { field } from '../form-data';
import '../../../src/index';
import type {
  ClioButton,
  ClioDataTable,
  ClioDialog,
  ClioSelect,
  ClioTextField,
  ClioToast,
  DataTableColumn,
} from '../../../src/index';
import {
  attorneys,
  formatDate,
  formatMoney,
  matters as sample,
  practiceAreas,
  type Matter,
} from '../data/matters';

const $ = <T extends Element>(selector: string) => document.querySelector<T>(selector)!;

const table = $<ClioDataTable<Matter>>('#matters');
const search = $<ClioTextField>('#q');
const status = $<ClioSelect>('#status');
const area = $<ClioSelect>('#area');
const attorney = $<ClioSelect>('#attorney');
const count = $<HTMLElement>('#matter-count');
const summary = $<HTMLElement>('#selection-summary');
const closeSelected = $<ClioButton>('#close-selected');
const clearSelection = $<ClioButton>('#clear-selection');
const resetFilters = $<ClioButton>('#reset-filters');
const matterDialog = $<ClioDialog>('#matter-dialog');
const matterForm = $<HTMLFormElement>('#matter-form');
const closeDialog = $<ClioDialog>('#close-dialog');
const toaster = $<ClioToast>('#toaster');

let matters: Matter[] = sample.map((m) => ({ ...m }));
const today = '2026-12-14';

// Options come from data, the way options_for_select would render them.
function fillOptions(select: Element, values: string[], all?: string): void {
  const options = values.map((v) => new Option(v, v));
  if (all) options.unshift(new Option(all, ''));
  select.replaceChildren(...options);
}
fillOptions(area, practiceAreas, 'All practice areas');
fillOptions(attorney, attorneys, 'All attorneys');
fillOptions(matterForm.querySelector('[name="area"]')!, practiceAreas);
fillOptions(matterForm.querySelector('[name="attorney"]')!, attorneys);

function matterCell(m: Matter): Node {
  const wrap = document.createElement('span');
  wrap.style.display = 'block';
  wrap.style.minWidth = '13rem';
  const number = document.createElement('strong');
  number.textContent = m.number;
  number.style.fontWeight = '600';
  const description = document.createElement('span');
  description.textContent = m.description;
  description.style.cssText = 'display:block;color:var(--clio-color-text-muted)';
  wrap.append(number, description);
  return wrap;
}

function statusCell(m: Matter): Node {
  const span = document.createElement('span');
  span.textContent = m.status;
  if (m.status === 'Closed') span.style.color = 'var(--clio-color-text-muted)';
  if (m.status === 'Pending') span.style.color = 'var(--clio-color-text-warning)';
  return span;
}

const columns: DataTableColumn<Matter>[] = [
  { key: 'number', label: 'Matter', sortable: true, render: matterCell },
  { key: 'client', label: 'Client', sortable: true },
  { key: 'attorney', label: 'Responsible attorney', sortable: true },
  { key: 'status', label: 'Status', sortable: true, render: statusCell },
  { key: 'opened', label: 'Opened', sortable: true, type: 'date', format: formatDate },
  { key: 'unbilled', label: 'Unbilled', sortable: true, type: 'number', format: formatMoney },
];
table.columns = columns;
table.style.setProperty('--clio-data-table-min-width', '56rem');

function filtered(): Matter[] {
  const q = search.value.trim().toLowerCase();
  return matters.filter(
    (m) =>
      (!q || `${m.number} ${m.client} ${m.description}`.toLowerCase().includes(q)) &&
      (!status.value || m.status === status.value) &&
      (!area.value || m.area === area.value) &&
      (!attorney.value || m.attorney === attorney.value),
  );
}

function render(): void {
  const rows = filtered();
  table.rows = rows;
  const unbilled = rows.reduce((sum, m) => sum + (m.unbilled ?? 0), 0);
  count.textContent = `${rows.length} of ${matters.length} matters · ${formatMoney(unbilled)} unbilled`;
  const anyFilter = Boolean(search.value || status.value || area.value || attorney.value);
  resetFilters.hidden = !anyFilter;
}

function renderSelection(): void {
  const n = table.selected.length;
  summary.textContent = n ? `${n} selected` : '';
  closeSelected.hidden = n === 0;
  clearSelection.hidden = n === 0;
}

for (const control of [search, status, area, attorney]) {
  control.addEventListener('input', render);
  control.addEventListener('change', render);
}
$('#filters').addEventListener('submit', (e) => e.preventDefault());
table.addEventListener('clio-selection-change', renderSelection);
clearSelection.addEventListener('click', () => {
  table.selected = [];
  renderSelection();
});
resetFilters.addEventListener('click', () => {
  search.value = '';
  status.value = '';
  area.value = '';
  attorney.value = '';
  render();
  search.focus();
});

// Close selected matters, with undo.
closeSelected.addEventListener('click', () => {
  const n = table.selected.length;
  closeDialog.label = n === 1 ? 'Close 1 matter?' : `Close ${n} matters?`;
  $('#close-dialog-text').textContent =
    'Closed matters stop accepting time entries. Unbilled time stays on the matter and can still be billed.';
  closeDialog.show();
});
closeDialog.addEventListener('clio-close', (event) => {
  if ((event as CustomEvent<{ returnValue: string }>).detail.returnValue !== 'close') return;
  const ids = new Set(table.selected);
  const before = new Map<number, Matter['status']>();
  for (const m of matters) {
    if (ids.has(String(m.id)) && m.status !== 'Closed') {
      before.set(m.id, m.status);
      m.status = 'Closed';
    }
  }
  matters = [...matters];
  table.selected = [];
  renderSelection();
  render();
  const n = before.size;
  toaster.show(n === 1 ? '1 matter closed' : `${n} matters closed`, {
    variant: 'success',
    action: {
      label: 'Undo',
      onClick: () => {
        matters = matters.map((m) => (before.has(m.id) ? { ...m, status: before.get(m.id)! } : m));
        render();
        toaster.show(n === 1 ? 'Matter reopened' : `${n} matters reopened`);
      },
    },
  });
});

// New matter.
$('#new-matter').addEventListener('click', () => {
  matterForm.reset();
  const opened = matterForm.querySelector<ClioTextField>('[name="opened"]')!;
  opened.value = today;
  matterDialog.show();
});

matterForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const data = new FormData(matterForm);
  const client = field(data, 'client').trim();
  const id = Math.max(...matters.map((m) => m.id)) + 1;
  // Matter numbers use the client's surname, or a company's first word.
  const words = client
    .replace(/\(.*\)/, '')
    .trim()
    .split(/\s+/);
  const company = /\b(ltd|inc|corp|llp|llc|co-operative|corporation|limited)\.?$/i.test(client);
  const surname = (company ? words[0] : words.at(-1)) ?? client;
  const matter: Matter = {
    id,
    number: `${String(id).padStart(5, '0')}-${surname}`,
    description: field(data, 'description').trim(),
    client,
    attorney: field(data, 'attorney'),
    area: field(data, 'area'),
    status: 'Open',
    opened: field(data, 'opened'),
    unbilled: null,
  };
  matters = [matter, ...matters];
  matterDialog.close('created');
  // Show the new matter even if the current filters would hide it.
  search.value = '';
  status.value = '';
  area.value = '';
  attorney.value = '';
  table.sortBy('opened', 'descending');
  render();
  toaster.show(`Matter ${matter.number} created`, {
    variant: 'success',
    action: {
      label: 'Undo',
      onClick: () => {
        matters = matters.filter((m) => m.id !== id);
        render();
        toaster.show(`${matter.number} removed`);
      },
    },
  });
});

// Deep link from other pages: /example.html?q=00142-Henderson
const q = new URLSearchParams(location.search).get('q');
if (q) search.value = q;
render();
renderSelection();
