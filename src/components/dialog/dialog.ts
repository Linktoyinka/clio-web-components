import {
  LitElement,
  css,
  html,
  nothing,
  type PropertyDeclarations,
  type PropertyValues,
} from 'lit';
import { containsDeep, deepActiveElement, tabbables } from '../../core/focus.js';
import { baseStyles, focusRing } from '../../core/shared-styles.js';

export type DialogCloseSource = 'escape' | 'close-button' | 'backdrop';
export interface DialogRequestCloseDetail {
  source: DialogCloseSource;
}
export interface DialogCloseDetail {
  returnValue: string;
}

let nextId = 0;

/**
 * A modal dialog built on the native <dialog>: the rest of the page becomes
 * inert, it sits in the top layer, and it is labelled by its heading.
 *
 * Focus moves to the first [autofocus] element (else the first field or
 * button) on open, Tab and Shift+Tab wrap inside it, and focus goes back to
 * whatever opened it on close.
 *
 * Any slotted element with `data-dialog-close` closes it; its `value` becomes
 * the dialog's returnValue.
 *
 * @tag clio-dialog
 * @slot - The body.
 * @slot description - Optional text under the heading, read as the dialog's description.
 * @slot footer - Actions, right-aligned. Put the primary action last.
 * @csspart dialog - The native dialog.
 * @csspart header - Heading row.
 * @csspart body - Scrollable body.
 * @csspart footer - Footer row.
 * @fires clio-open - After the dialog opens.
 * @fires clio-request-close - Cancelable. Before Escape, the close button or a backdrop click closes it; detail.source says which.
 * @fires clio-close - After it closes. detail.returnValue is the value of the control that closed it.
 */
export class ClioDialog extends LitElement {
  static override properties: PropertyDeclarations = {
    open: { type: Boolean, reflect: true },
    label: { type: String },
    size: { type: String, reflect: true },
    lightDismiss: { type: Boolean, attribute: 'light-dismiss' },
    closeLabel: { type: String, attribute: 'close-label' },
    hasDescription: { state: true },
  };

  static override styles = [
    baseStyles,
    css`
      :host {
        display: contents;
      }
      dialog {
        width: min(100% - 2 * var(--clio-space-4), 35rem);
        max-height: min(100% - 2 * var(--clio-space-8), 48rem);
        padding: 0;
        color: var(--clio-color-text);
        background: var(--clio-color-surface);
        border: 0;
        border-radius: var(--clio-radius-lg);
        box-shadow: var(--clio-elevation-3);
        overflow: hidden;
        flex-direction: column;
      }
      dialog[open] {
        display: flex;
        animation: enter var(--clio-duration-medium) var(--clio-easing-standard);
      }
      :host([size='sm']) dialog {
        width: min(100% - 2 * var(--clio-space-4), 25rem);
      }
      :host([size='lg']) dialog {
        width: min(100% - 2 * var(--clio-space-4), 50rem);
      }
      dialog::backdrop {
        background: var(--clio-color-backdrop);
      }
      @keyframes enter {
        from {
          opacity: 0;
          transform: translateY(8px);
        }
      }
      header {
        display: flex;
        align-items: flex-start;
        gap: var(--clio-space-4);
        padding: var(--clio-space-5) var(--clio-space-6) var(--clio-space-4);
      }
      .titles {
        flex: 1;
        min-width: 0;
      }
      h2 {
        margin: 0;
        font-size: var(--clio-font-size-xl);
        line-height: var(--clio-line-height-xl);
        font-weight: var(--clio-font-weight-semibold);
      }
      .description {
        margin-top: var(--clio-space-1);
        font-size: var(--clio-font-size-sm);
        line-height: var(--clio-line-height-sm);
        color: var(--clio-color-text-muted);
      }
      .close {
        flex: none;
        display: grid;
        place-items: center;
        width: var(--clio-control-height-md);
        height: var(--clio-control-height-md);
        margin: calc(-1 * var(--clio-space-2)) calc(-1 * var(--clio-space-3)) 0 0;
        padding: 0;
        color: var(--clio-color-text-muted);
        background: transparent;
        border: 0;
        border-radius: var(--clio-radius-md);
        cursor: pointer;
      }
      .close:hover {
        color: var(--clio-color-text);
        background: var(--clio-color-surface-hover);
      }
      .close:focus-visible {
        ${focusRing}
      }
      .body {
        flex: 1;
        min-height: 0;
        overflow-y: auto;
        padding: 0 var(--clio-space-6) var(--clio-space-6);
        font-size: var(--clio-font-size-md);
        line-height: var(--clio-line-height-md);
      }
      footer {
        display: flex;
        flex-wrap: wrap;
        justify-content: flex-end;
        gap: var(--clio-space-2);
        padding: var(--clio-space-4) var(--clio-space-6);
        border-top: 1px solid var(--clio-color-border);
        background: var(--clio-color-surface-subtle);
      }
      footer.empty {
        display: none;
      }
    `,
  ];

  declare open: boolean;
  /** Heading text; also the dialog's accessible name. Required. */
  declare label: string;
  declare size: 'sm' | 'md' | 'lg';
  /** Close on a backdrop click. Off by default so a half-filled form is never lost. */
  declare lightDismiss: boolean;
  /** Accessible name of the X button. */
  declare closeLabel: string;
  declare private hasDescription: boolean;

  /** Value of the control that closed the dialog, like HTMLDialogElement.returnValue. */
  returnValue = '';

  private readonly uid = `clio-dialog-${++nextId}`;
  private opener: HTMLElement | null = null;
  private hasFooter = false;
  private savedOverflow = '';

  constructor() {
    super();
    this.open = false;
    this.label = '';
    this.size = 'md';
    this.lightDismiss = false;
    this.closeLabel = 'Close';
    this.hasDescription = false;
    this.addEventListener('click', this.onLightClick);
  }

  private get dialog(): HTMLDialogElement | null {
    return this.renderRoot.querySelector('dialog');
  }

  /** Opens the dialog. Same as setting `open`. */
  show(): void {
    this.open = true;
  }

  /** Closes the dialog with an optional return value. */
  close(returnValue?: string): void {
    if (returnValue !== undefined) this.returnValue = returnValue;
    this.open = false;
  }

  /** Asks to close; listeners to clio-request-close may cancel it. */
  requestClose(source: DialogCloseSource, returnValue?: string): boolean {
    const allowed = this.dispatchEvent(
      new CustomEvent<DialogRequestCloseDetail>('clio-request-close', {
        detail: { source },
        bubbles: true,
        composed: true,
        cancelable: true,
      }),
    );
    if (allowed) this.close(returnValue);
    return allowed;
  }

  protected override updated(changed: PropertyValues<this>): void {
    if (!changed.has('open')) return;
    const dialog = this.dialog;
    if (!dialog) return;
    if (this.open && !dialog.open) this.openNow(dialog);
    if (!this.open && dialog.open) this.closeNow(dialog);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    if (this.open) this.unlockScroll();
  }

  private openNow(dialog: HTMLDialogElement): void {
    const active = deepActiveElement();
    this.opener = active instanceof HTMLElement && active !== document.body ? active : null;
    this.returnValue = '';
    dialog.showModal();
    this.lockScroll();
    this.focusInitial();
    this.dispatchEvent(new CustomEvent('clio-open', { bubbles: true, composed: true }));
  }

  private closeNow(dialog: HTMLDialogElement): void {
    dialog.close();
    this.unlockScroll();
    const opener = this.opener;
    this.opener = null;
    if (opener?.isConnected) opener.focus();
    this.dispatchEvent(
      new CustomEvent<DialogCloseDetail>('clio-close', {
        detail: { returnValue: this.returnValue },
        bubbles: true,
        composed: true,
      }),
    );
  }

  private lockScroll(): void {
    this.savedOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
  }

  private unlockScroll(): void {
    document.documentElement.style.overflow = this.savedOverflow;
  }

  private stops(): HTMLElement[] {
    const dialog = this.dialog;
    return dialog ? tabbables([...dialog.children]) : [];
  }

  private focusInitial(): void {
    const requested = this.querySelector<HTMLElement>('[autofocus]');
    if (requested) {
      requested.focus();
      return;
    }
    const stops = this.stops();
    // Skip the X button when there is something more useful to start on.
    const first = stops.find((s) => !s.classList.contains('close')) ?? stops[0];
    (first ?? this.dialog)?.focus();
  }

  private onKeydown = (event: KeyboardEvent): void => {
    if (event.key !== 'Tab') return;
    const stops = this.stops();
    if (!stops.length) {
      event.preventDefault();
      return;
    }
    const active = deepActiveElement();
    const index = stops.findIndex((s) => containsDeep(s, active));
    const last = stops.length - 1;
    if (event.shiftKey && index <= 0) {
      event.preventDefault();
      stops[last]!.focus();
    } else if (!event.shiftKey && (index === last || index === -1)) {
      event.preventDefault();
      stops[0]!.focus();
    }
  };

  private onCancel = (event: Event): void => {
    // Escape: the browser would close the dialog itself; route it through
    // requestClose so listeners can keep it open (unsaved changes, say).
    event.preventDefault();
    this.requestClose('escape');
  };

  private onDialogClick = (event: MouseEvent): void => {
    // A click whose target is the <dialog> itself landed on the backdrop.
    const dialog = this.dialog;
    if (dialog && event.target === dialog && this.lightDismiss) {
      const rect = dialog.getBoundingClientRect();
      const inside =
        event.clientX >= rect.left &&
        event.clientX <= rect.right &&
        event.clientY >= rect.top &&
        event.clientY <= rect.bottom;
      if (!inside) this.requestClose('backdrop');
    }
  };

  private onLightClick = (event: MouseEvent): void => {
    const trigger = (event.target as Element | null)?.closest?.('[data-dialog-close]');
    if (!trigger || !this.contains(trigger)) return;
    if (trigger.matches(':disabled')) return;
    const value = (trigger as HTMLButtonElement).value ?? trigger.getAttribute('value') ?? '';
    this.close(value);
  };

  private onSlotChange = (event: Event): void => {
    const slot = event.target as HTMLSlotElement;
    const filled = slot
      .assignedNodes({ flatten: true })
      .some((n) => n.nodeType === Node.ELEMENT_NODE || n.textContent?.trim());
    if (slot.name === 'footer') {
      this.hasFooter = filled;
      this.renderRoot.querySelector('footer')?.classList.toggle('empty', !filled);
    }
    if (slot.name === 'description') this.hasDescription = filled;
  };

  override render() {
    const headingId = `${this.uid}-title`;
    const descId = `${this.uid}-desc`;
    return html`
      <dialog
        part="dialog"
        aria-labelledby=${headingId}
        aria-describedby=${this.hasDescription ? descId : nothing}
        @keydown=${this.onKeydown}
        @cancel=${this.onCancel}
        @click=${this.onDialogClick}
      >
        <header part="header">
          <div class="titles">
            <h2 id=${headingId}>${this.label}</h2>
            <div id=${descId} class="description" ?hidden=${!this.hasDescription}>
              <slot name="description" @slotchange=${this.onSlotChange}></slot>
            </div>
          </div>
          <button
            class="close"
            type="button"
            aria-label=${this.closeLabel}
            @click=${() => this.requestClose('close-button')}
          >
            <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
              <path
                d="m5.5 5.5 9 9m0-9-9 9"
                fill="none"
                stroke="currentColor"
                stroke-width="1.7"
                stroke-linecap="round"
              />
            </svg>
          </button>
        </header>
        <div class="body" part="body"><slot></slot></div>
        <footer part="footer" class=${this.hasFooter ? '' : 'empty'}>
          <slot name="footer" @slotchange=${this.onSlotChange}></slot>
        </footer>
      </dialog>
    `;
  }
}
