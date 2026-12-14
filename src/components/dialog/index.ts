import { defineElement } from '../../core/define.js';
import { ClioDialog } from './dialog.js';

export { ClioDialog };
export type { DialogCloseDetail, DialogCloseSource, DialogRequestCloseDetail } from './dialog.js';

defineElement('clio-dialog', ClioDialog);

declare global {
  interface HTMLElementTagNameMap {
    'clio-dialog': ClioDialog;
  }
}
