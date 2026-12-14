import {
  LitElement,
  css,
  html,
  nothing,
  type PropertyDeclarations,
  type PropertyValues,
} from 'lit';
import { live } from 'lit/directives/live.js';
import { repeat } from 'lit/directives/repeat.js';
import { baseStyles, focusRing } from '../../core/shared-styles.js';

export type DataTableRow = Record<string, unknown>;
export type SortDirection = 'ascending' | 'descending';

export interface DataTableColumn<Row extends DataTableRow = DataTableRow> {
  /** Property of the row to show and sort by. */
  key: string;
  /** Header text. */
  label: string;
  sortable?: boolean;
  /** How to sort: text (natural, locale aware), number or date. Default text. */
  type?: 'text' | 'number' | 'date';
  /** Numbers read best right-aligned. Defaults to end for type number. */
  align?: 'start' | 'end';
  /** CSS width, e.g. "8rem". */
  width?: string;
  /** Formats the value as text, e.g. a date or currency. */
  format?: (value: unknown, row: Row) => string;
  /** Turns the cell into a link. */
  href?: (row: Row) => string;
  /** Full control: return a DOM node or a string. Wins over format and href. */
  render?: (row: Row) => Node | string;
}

export interface DataTableSortDetail {
  key: string;
  direction: SortDirection;
}
export interface DataTableSelectionDetail {
  selected: string[];
}

function text(v: unknown): string {
  if (typeof v === 'string') return v;
  if (typeof v === 'number' || typeof v === 'boolean' || typeof v === 'bigint') return v.toString();
  return v === null || v === undefined ? '' : JSON.stringify(v);
}

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

function compare(a: unknown, b: unknown, type: DataTableColumn['type']): number {
  const empty = (v: unknown) => v === null || v === undefined || v === '';
  if (empty(a) || empty(b)) return empty(a) === empty(b) ? 0 : empty(a) ? 1 : -1;
  if (type === 'number') return Number(a) - Number(b);
  if (type === 'date') return Date.parse(text(a)) - Date.parse(text(b));
  return collator.compare(text(a), text(b));
}

/**
 * A data table for lists like matters, contacts or bills: sortable columns,
 * row selection with select-all, and loading and empty states.
 *
 * It renders a real <table>, so screen readers get rows, columns and headers
 * for free. Sorted columns carry aria-sort; sort buttons and checkboxes are
 * ordinary focusable controls.
 *
 * Give it data as properties (`el.columns = [...]; el.rows = [...]`) or, from
 * a server template, as JSON attributes (`columns='[...]' rows='[...]'`).
 *
 * @tag clio-data-table
 * @slot empty - Shown when there are no rows and it is not loading.
 * @csspart table - The table.
 * @cssprop --clio-data-table-min-width - Narrower than this, the table scrolls sideways. Default 48rem.
 * @fires clio-sort - Cancelable. Before a header sorts; detail { key, direction }. With `manual-sort`, rows are not reordered, so a server can do it.
 * @fires clio-selection-change - Detail { selected } lists the selected row ids.
 */
export class ClioDataTable<Row extends DataTableRow = DataTableRow> extends LitElement {
  static override properties: PropertyDeclarations = {
    label: { type: String },
    columns: { type: Array },
    rows: { type: Array },
    rowKey: { type: String, attribute: 'row-key' },
    rowLabelKey: { type: String, attribute: 'row-label-key' },
    selectable: { type: Boolean, reflect: true },
    selected: { type: Array },
    sortKey: { type: String, attribute: 'sort-key', reflect: true },
    sortDirection: { type: String, attribute: 'sort-direction', reflect: true },
    manualSort: { type: Boolean, attribute: 'manual-sort' },
    loading: { type: Boolean, reflect: true },
    emptyLabel: { type: String, attribute: 'empty-label' },
    overflowing: { state: true },
  };

  static override styles = [
    baseStyles,
    css`
      :host {
        display: block;
        /* As a grid or flex item, never grow to the table's width; scroll instead. */
        min-width: 0;
        color: var(--clio-color-text);
        font-size: var(--clio-font-size-sm);
        line-height: var(--clio-line-height-sm);
      }
      .scroller {
        overflow-x: auto;
        border-radius: var(--clio-radius-sm);
      }
      .scroller:focus-visible {
        ${focusRing}
      }
      table {
        width: 100%;
        /* Below this, scroll sideways rather than crush columns into one word per line. */
        min-width: var(--clio-data-table-min-width, 48rem);
        border-collapse: separate;
        border-spacing: 0;
      }
      th,
      td {
        padding: var(--clio-space-3) var(--clio-space-4);
        text-align: start;
        vertical-align: middle;
        border-bottom: 1px solid var(--clio-color-border);
      }
      th {
        height: var(--clio-control-height-lg);
        padding-block: 0;
        font-weight: var(--clio-font-weight-semibold);
        color: var(--clio-color-text-muted);
        white-space: nowrap;
        border-bottom-color: var(--clio-color-border-strong);
      }
      .end {
        text-align: end;
      }
      .numeric {
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
      }
      tbody tr:hover td {
        background: var(--clio-color-surface-hover);
      }
      tbody tr[data-selected] td {
        background: var(--clio-color-surface-selected);
      }
      .sort {
        display: inline-flex;
        align-items: center;
        gap: var(--clio-space-1);
        min-height: var(--clio-control-height-md);
        margin-inline: calc(-1 * var(--clio-space-2));
        padding: 0 var(--clio-space-2);
        font: inherit;
        color: inherit;
        background: transparent;
        border: 0;
        border-radius: var(--clio-radius-md);
        cursor: pointer;
        white-space: nowrap;
      }
      .end .sort {
        flex-direction: row-reverse;
      }
      .sort:hover,
      th[aria-sort] .sort {
        color: var(--clio-color-text);
      }
      .sort:focus-visible {
        ${focusRing}
      }
      .sort svg {
        flex: none;
        opacity: 0.45;
      }
      th[aria-sort] .sort svg {
        opacity: 1;
        color: var(--clio-color-primary);
      }
      .check-cell {
        width: 1px;
        padding-inline: var(--clio-space-2) 0;
      }
      .check {
        display: grid;
        place-items: center;
        width: var(--clio-control-height-md);
        height: var(--clio-control-height-md);
        border-radius: var(--clio-radius-md);
        cursor: pointer;
      }
      .check:hover {
        background: var(--clio-color-border);
      }
      input[type='checkbox'] {
        width: 18px;
        height: 18px;
        margin: 0;
        accent-color: var(--clio-color-primary);
        cursor: pointer;
      }
      input[type='checkbox']:focus-visible {
        ${focusRing}
        border-radius: var(--clio-radius-sm);
      }
      a {
        color: var(--clio-color-text-link);
        font-weight: var(--clio-font-weight-medium);
        text-decoration: none;
        border-radius: var(--clio-radius-sm);
      }
      a:hover {
        text-decoration: underline;
        text-underline-offset: 2px;
      }
      a:focus-visible {
        ${focusRing}
      }
      .state td {
        padding-block: var(--clio-space-12);
        text-align: center;
        color: var(--clio-color-text-muted);
      }
      .state:hover td {
        background: transparent;
      }
      .skeleton td span {
        display: block;
        height: 0.625rem;
        border-radius: var(--clio-radius-full);
        background: var(--clio-color-surface-sunken);
        animation: pulse 1.4s ease-in-out infinite;
      }
      @keyframes pulse {
        50% {
          opacity: 0.5;
        }
      }
      @media (prefers-reduced-motion: reduce) {
        .skeleton td span {
          animation: none;
        }
      }
      :host([loading]) tbody:not(.skeletons) {
        opacity: 0.55;
      }
    `,
  ];

  /** Accessible name for the table (rendered as a visually hidden caption). */
  declare label: string;
  declare columns: DataTableColumn<Row>[];
  declare rows: Row[];
  /** Row property that uniquely identifies a row. Default "id". */
  declare rowKey: string;
  /** Row property used to name each row's checkbox ("Select 00142-Henderson"). Defaults to the first column. */
  declare rowLabelKey: string;
  /** Adds a checkbox column and a select-all checkbox. */
  declare selectable: boolean;
  /** Ids of selected rows. */
  declare selected: string[];
  declare sortKey: string;
  declare sortDirection: SortDirection;
  /** Do not reorder rows on sort; listen to clio-sort and supply sorted rows. */
  declare manualSort: boolean;
  /** Shows skeleton rows (or dims existing ones) and sets aria-busy. */
  declare loading: boolean;
  declare emptyLabel: string;
  declare private overflowing: boolean;

  private resizeObserver = new ResizeObserver(() => this.measure());

  constructor() {
    super();
    this.label = '';
    this.columns = [];
    this.rows = [];
    this.rowKey = 'id';
    this.rowLabelKey = '';
    this.selectable = false;
    this.selected = [];
    this.sortKey = '';
    this.sortDirection = 'ascending';
    this.manualSort = false;
    this.loading = false;
    this.emptyLabel = 'No results';
    this.overflowing = false;
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.resizeObserver.disconnect();
  }

  protected override firstUpdated(): void {
    const scroller = this.renderRoot.querySelector('.scroller');
    if (scroller) this.resizeObserver.observe(scroller);
    const table = this.renderRoot.querySelector('table');
    if (table) this.resizeObserver.observe(table);
  }

  protected override updated(changed: PropertyValues<this>): void {
    if (changed.has('rows') && this.selected.length) {
      // Drop selections for rows that are no longer there (filtered or deleted).
      const ids = new Set(this.rows.map((r) => this.idOf(r)));
      const kept = this.selected.filter((id) => ids.has(id));
      if (kept.length !== this.selected.length) this.setSelected(kept);
    }
    const all = this.renderRoot.querySelector<HTMLInputElement>('thead input[type="checkbox"]');
    if (all) {
      const count = this.selectedSet.size;
      all.indeterminate = count > 0 && count < this.rows.length;
    }
  }

  /** The rows in display order (sorted unless manual-sort). */
  get sortedRows(): Row[] {
    const column = this.columns.find((c) => c.key === this.sortKey);
    if (!column || this.manualSort) return this.rows;
    const dir = this.sortDirection === 'descending' ? -1 : 1;
    return this.rows.toSorted((a, b) => {
      const result = compare(a[column.key], b[column.key], column.type);
      // Keep blanks last in both directions.
      const blank = (v: unknown) => v === null || v === undefined || v === '';
      return blank(a[column.key]) || blank(b[column.key]) ? result : result * dir;
    });
  }

  /** The selected row objects. */
  get selectedRows(): Row[] {
    const set = this.selectedSet;
    return this.rows.filter((r) => set.has(this.idOf(r)));
  }

  /** Sorts by a column, as a header click would (fires clio-sort). */
  sortBy(key: string, direction?: SortDirection): void {
    const next: SortDirection =
      direction ??
      (this.sortKey === key && this.sortDirection === 'ascending' ? 'descending' : 'ascending');
    const proceed = this.dispatchEvent(
      new CustomEvent<DataTableSortDetail>('clio-sort', {
        detail: { key, direction: next },
        bubbles: true,
        composed: true,
        cancelable: true,
      }),
    );
    if (!proceed) return;
    this.sortKey = key;
    this.sortDirection = next;
  }

  private get selectedSet(): Set<string> {
    return new Set(this.selected);
  }

  private idOf(row: Row): string {
    return String(row[this.rowKey]);
  }

  private measure(): void {
    const scroller = this.renderRoot.querySelector('.scroller');
    if (scroller) this.overflowing = scroller.scrollWidth > scroller.clientWidth + 1;
  }

  private setSelected(ids: string[]): void {
    this.selected = ids;
    this.dispatchEvent(
      new CustomEvent<DataTableSelectionDetail>('clio-selection-change', {
        detail: { selected: [...ids] },
        bubbles: true,
        composed: true,
      }),
    );
  }

  private toggleRow(row: Row, checked: boolean): void {
    const id = this.idOf(row);
    const set = this.selectedSet;
    if (checked) set.add(id);
    else set.delete(id);
    // Keep selection in row order, so event detail is predictable.
    this.setSelected(this.rows.map((r) => this.idOf(r)).filter((r) => set.has(r)));
  }

  private toggleAll = (): void => {
    const everything = this.rows.length > 0 && this.selectedSet.size === this.rows.length;
    this.setSelected(everything ? [] : this.rows.map((r) => this.idOf(r)));
  };

  private alignOf(column: DataTableColumn<Row>): string {
    const end = (column.align ?? (column.type === 'number' ? 'end' : 'start')) === 'end';
    const numeric = column.type === 'number' || column.type === 'date';
    return [end ? 'end' : '', numeric ? 'numeric' : ''].filter(Boolean).join(' ');
  }

  private rowName(row: Row): string {
    const key = this.rowLabelKey || this.columns[0]?.key || this.rowKey;
    return text(row[key] ?? this.idOf(row));
  }

  private renderCell(column: DataTableColumn<Row>, row: Row) {
    if (column.render) return column.render(row);
    const value = row[column.key];
    const shown = column.format
      ? column.format(value, row)
      : value === null || value === undefined
        ? ''
        : text(value);
    if (column.href) return html`<a href=${column.href(row)}>${shown}</a>`;
    return shown;
  }

  private renderHeader(column: DataTableColumn<Row>) {
    const active = this.sortKey === column.key;
    const ariaSort = active ? this.sortDirection : nothing;
    const style = column.width ? `width:${column.width}` : nothing;
    if (!column.sortable) {
      return html`<th scope="col" class=${this.alignOf(column)} style=${style}>
        ${column.label}
      </th>`;
    }
    const up = active && this.sortDirection === 'ascending';
    const down = active && this.sortDirection === 'descending';
    return html`<th scope="col" class=${this.alignOf(column)} style=${style} aria-sort=${ariaSort}>
      <button class="sort" type="button" @click=${() => this.sortBy(column.key)}>
        <span>${column.label}</span>
        <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
          <path
            d="M3 4.5 6 1.5l3 3"
            fill="none"
            stroke="currentColor"
            stroke-width="1.4"
            stroke-linecap="round"
            stroke-linejoin="round"
            opacity=${down ? 0.3 : 1}
          />
          <path
            d="M3 7.5 6 10.5l3-3"
            fill="none"
            stroke="currentColor"
            stroke-width="1.4"
            stroke-linecap="round"
            stroke-linejoin="round"
            opacity=${up ? 0.3 : 1}
          />
        </svg>
      </button>
    </th>`;
  }

  private renderBody() {
    const span = this.columns.length + (this.selectable ? 1 : 0);
    if (this.loading && this.rows.length === 0) {
      const widths = ['72%', '48%', '60%', '40%', '66%'];
      return html`<tbody class="skeletons">
        ${widths.map(
          (w, i) =>
            html`<tr class="skeleton" aria-hidden="true">
              ${this.selectable ? html`<td class="check-cell"></td>` : nothing}
              ${this.columns.map(
                (_c, j) =>
                  html`<td><span style="width:${j === 0 ? w : widths[(i + j) % 5]}"></span></td>`,
              )}
            </tr>`,
        )}
      </tbody>`;
    }
    if (this.rows.length === 0) {
      return html`<tbody>
        <tr class="state">
          <td colspan=${span}><slot name="empty">${this.emptyLabel}</slot></td>
        </tr>
      </tbody>`;
    }
    const selected = this.selectedSet;
    return html`<tbody>
      ${repeat(
        this.sortedRows,
        (row) => this.idOf(row),
        (row) => {
          const isSelected = selected.has(this.idOf(row));
          return html`<tr ?data-selected=${isSelected}>
            ${
              this.selectable
                ? html`<td class="check-cell">
                    <label class="check">
                      <input
                        type="checkbox"
                        .checked=${live(isSelected)}
                        aria-label="Select ${this.rowName(row)}"
                        @change=${(e: Event) =>
                          this.toggleRow(row, (e.target as HTMLInputElement).checked)}
                      />
                    </label>
                  </td>`
                : nothing
            }
            ${this.columns.map(
              (c) => html`<td class=${this.alignOf(c)}>${this.renderCell(c, row)}</td>`,
            )}
          </tr>`;
        },
      )}
    </tbody>`;
  }

  override render() {
    const count = this.selectedSet.size;
    const all = this.rows.length > 0 && count === this.rows.length;
    return html`
      <div
        class="scroller"
        tabindex=${this.overflowing ? '0' : nothing}
        role=${this.overflowing ? 'region' : nothing}
        aria-label=${this.overflowing ? this.label : nothing}
      >
        <table part="table" aria-busy=${this.loading ? 'true' : nothing}>
          ${
            this.label
              ? html`<caption class="sr-only">
                  ${this.label}
                </caption>`
              : nothing
          }
          <thead>
            <tr>
              ${
                this.selectable
                  ? html`<th scope="col" class="check-cell">
                      <label class="check">
                        <input
                          type="checkbox"
                          aria-label="Select all rows"
                          .checked=${live(all)}
                          ?disabled=${this.rows.length === 0}
                          @change=${this.toggleAll}
                        />
                      </label>
                    </th>`
                  : nothing
              }
              ${this.columns.map((c) => this.renderHeader(c))}
            </tr>
          </thead>
          ${this.renderBody()}
        </table>
      </div>
      <p class="sr-only" role="status">${this.loading ? 'Loading' : ''}</p>
    `;
  }
}
