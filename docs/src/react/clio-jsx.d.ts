// JSX types for the Clio elements in React 19. React 19 sets properties on
// custom elements (so arrays and objects pass through) and binds `on<event>`
// props to DOM events of that exact name, e.g. onclio-sort -> "clio-sort".
import type { HTMLAttributes, Ref } from 'react';
import type { ClioButton } from '../../../src/components/button/index';
import type {
  ClioDataTable,
  DataTableColumn,
  DataTableSelectionDetail,
  DataTableSortDetail,
} from '../../../src/components/data-table/index';
import type { ClioDialog, DialogCloseDetail } from '../../../src/components/dialog/index';
import type { ClioSelect } from '../../../src/components/select/index';
import type { ClioTextField } from '../../../src/components/text-field/index';
import type { ClioToast } from '../../../src/components/toast/index';

type Base<T> = Omit<HTMLAttributes<T>, 'onChange' | 'onInput'> & {
  ref?: Ref<T>;
  class?: string;
  onInput?: (event: Event & { currentTarget: T }) => void;
  onChange?: (event: Event & { currentTarget: T }) => void;
};
type Field = {
  label?: string;
  hint?: string;
  error?: string;
  name?: string;
  value?: string;
  required?: boolean;
  disabled?: boolean;
};

declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      'clio-button': Base<ClioButton> & {
        variant?: 'primary' | 'secondary' | 'danger';
        size?: 'sm' | 'md';
        type?: 'button' | 'submit' | 'reset';
        name?: string;
        value?: string;
        href?: string;
        disabled?: boolean;
        loading?: boolean;
        autofocus?: boolean;
        'data-dialog-close'?: boolean;
      };
      'clio-text-field': Base<ClioTextField> &
        Field & { type?: string; placeholder?: string; autocomplete?: string };
      'clio-select': Base<ClioSelect> & Field & { placeholder?: string };
      'clio-dialog': Base<ClioDialog> & {
        label: string;
        open?: boolean;
        size?: 'sm' | 'md' | 'lg';
        'onclio-close'?: (event: CustomEvent<DialogCloseDetail>) => void;
      };
      'clio-toast': Base<ClioToast> & { duration?: number };
      'clio-data-table': Base<ClioDataTable> & {
        label: string;
        // Columns are typed loosely here; MattersPanel types its own column list.
        columns?: DataTableColumn<never>[];
        rows?: object[];
        selectable?: boolean;
        selected?: string[];
        'empty-label'?: string;
        'onclio-sort'?: (event: CustomEvent<DataTableSortDetail>) => void;
        'onclio-selection-change'?: (event: CustomEvent<DataTableSelectionDetail>) => void;
      };
    }
  }
}
