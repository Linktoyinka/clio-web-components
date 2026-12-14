import { defineElement } from '../../core/define.js';
import { ClioTextField } from './text-field.js';

export { ClioTextField };
export type { TextFieldType } from './text-field.js';

defineElement('clio-text-field', ClioTextField);

declare global {
  interface HTMLElementTagNameMap {
    'clio-text-field': ClioTextField;
  }
}
