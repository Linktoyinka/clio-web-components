import { defineElement } from '../../core/define.js';
import { ClioDataTable } from './data-table.js';

export { ClioDataTable };
export type {
  DataTableColumn,
  DataTableRow,
  DataTableSelectionDetail,
  DataTableSortDetail,
  SortDirection,
} from './data-table.js';

defineElement('clio-data-table', ClioDataTable);

declare global {
  interface HTMLElementTagNameMap {
    'clio-data-table': ClioDataTable;
  }
}
