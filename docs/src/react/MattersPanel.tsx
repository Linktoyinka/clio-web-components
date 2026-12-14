import { useMemo, useRef, useState } from 'react';
import type { DataTableColumn } from '../../../src/components/data-table/index';
import type { ClioToast } from '../../../src/components/toast/index';
import { formatMoney, matters as sample, type Matter } from '../data/matters';
import '../../../src/index';

const columns: DataTableColumn<Matter>[] = [
  { key: 'number', label: 'Matter', sortable: true },
  { key: 'client', label: 'Client', sortable: true },
  { key: 'status', label: 'Status' },
  { key: 'unbilled', label: 'Unbilled', sortable: true, type: 'number', format: formatMoney },
];

export function MattersPanel() {
  const [matters, setMatters] = useState(sample.filter((m) => m.status !== 'Closed'));
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [confirming, setConfirming] = useState(false);
  const toast = useRef<ClioToast>(null);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return matters.filter((m) => `${m.number} ${m.client}`.toLowerCase().includes(q));
  }, [matters, query]);

  const count = selected.length;
  const noun = count === 1 ? 'matter' : 'matters';

  function closeSelected(returnValue: string) {
    setConfirming(false);
    if (returnValue !== 'close') return;
    setMatters((all) => all.filter((m) => !selected.includes(String(m.id))));
    setSelected([]);
    toast.current?.show(`${count} ${noun} closed`, { variant: 'success' });
  }

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-end gap-3">
        <clio-text-field
          class="min-w-0 flex-1 basis-56"
          label="Filter by matter or client"
          type="search"
          value={query}
          onInput={(e) => setQuery(e.currentTarget.value)}
        />
        <clio-button variant="danger" disabled={count === 0} onClick={() => setConfirming(true)}>
          {count ? `Close ${count} ${noun}` : 'Close matters'}
        </clio-button>
      </div>

      <clio-data-table
        label="Open and pending matters"
        selectable
        columns={columns}
        rows={visible}
        selected={selected}
        empty-label="No matters match this filter"
        onclio-selection-change={(e) => setSelected(e.detail.selected)}
      />

      <clio-dialog
        label={`Close ${count} ${noun}?`}
        size="sm"
        open={confirming}
        onclio-close={(e) => closeSelected(e.detail.returnValue)}
      >
        <p>Closed matters stop accepting time entries. Unbilled time stays on the matter.</p>
        <clio-button slot="footer" variant="secondary" data-dialog-close value="keep" autofocus>
          Keep open
        </clio-button>
        <clio-button slot="footer" variant="danger" data-dialog-close value="close">
          Close {noun}
        </clio-button>
      </clio-dialog>

      <clio-toast ref={toast} />
    </div>
  );
}
