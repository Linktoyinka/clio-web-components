import { defineElement } from '../../core/define.js';
import { ClioSelect } from './select.js';

export { ClioSelect };

defineElement('clio-select', ClioSelect);

declare global {
  interface HTMLElementTagNameMap {
    'clio-select': ClioSelect;
  }
}
