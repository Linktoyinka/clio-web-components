import '../shell';
import '../../../src/components/button/index';
import '../../../src/components/data-table/index';
import type { ClioDataTable, DataTableColumn } from '../../../src/components/data-table/index';
import { formatDate, formatMoney, matters, type Matter } from '../data/matters';

const columns: DataTableColumn<Matter>[] = [
  {
    key: 'number',
    label: 'Matter',
    sortable: true,
    href: (m) => `/example.html?q=${encodeURIComponent(m.number)}`,
  },
  { key: 'client', label: 'Client', sortable: true },
  { key: 'attorney', label: 'Responsible attorney', sortable: true },
  { key: 'opened', label: 'Open date', sortable: true, type: 'date', format: formatDate },
  { key: 'unbilled', label: 'Unbilled', sortable: true, type: 'number', format: formatMoney },
];

const table = document.querySelector<ClioDataTable<Matter>>('#matters-table');
const result = document.querySelector('#selection-result');
if (table) {
  table.columns = columns;
  table.rows = matters.filter((m) => m.status !== 'Closed').slice(0, 6);
  table.sortKey = 'opened';
  table.sortDirection = 'descending';
  table.addEventListener('clio-selection-change', () => {
    const picked = table.selectedRows.map((m) => m.number);
    if (result) {
      result.textContent = picked.length
        ? `${picked.length} selected: ${picked.join(', ')}`
        : 'No matters selected';
    }
  });
}

interface Bill extends Record<string, unknown> {
  id: string;
  number: string;
  matter: string;
  amount: number;
}
const bills: Bill[] = [
  { id: 'BL-2291', number: 'BL-2291', matter: '00157-Okafor', amount: 615 },
  { id: 'BL-2288', number: 'BL-2288', matter: '00134-Sandhu', amount: 3825 },
  { id: 'BL-2284', number: 'BL-2284', matter: '00121-Nakamura', amount: 1940.25 },
];
const billsTable = document.querySelector<ClioDataTable<Bill>>('#bills-table');
if (billsTable) {
  billsTable.columns = [
    { key: 'number', label: 'Bill' },
    { key: 'matter', label: 'Matter' },
    { key: 'amount', label: 'Amount', type: 'number', format: formatMoney },
  ];
  billsTable.rows = bills;
  document.querySelector('#reload')?.addEventListener('click', () => {
    billsTable.rows = [];
    billsTable.loading = true;
    setTimeout(() => {
      billsTable.rows = bills;
      billsTable.loading = false;
    }, 1400);
  });
  document.querySelector('#clear')?.addEventListener('click', () => {
    billsTable.loading = false;
    billsTable.rows = [];
  });
}
