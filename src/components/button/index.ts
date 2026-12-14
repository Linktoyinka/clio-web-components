import { defineElement } from '../../core/define.js';
import { ClioButton } from './button.js';

export { ClioButton };
export type { ButtonSize, ButtonType, ButtonVariant } from './button.js';

defineElement('clio-button', ClioButton);

declare global {
  interface HTMLElementTagNameMap {
    'clio-button': ClioButton;
  }
}
