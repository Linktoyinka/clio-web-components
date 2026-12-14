import { defineElement } from '../../core/define.js';
import { ClioToast } from './toast.js';

export { ClioToast };
export type { ToastDetail, ToastDismissReason, ToastOptions, ToastVariant } from './toast.js';

defineElement('clio-toast', ClioToast);

declare global {
  interface HTMLElementTagNameMap {
    'clio-toast': ClioToast;
  }
}
