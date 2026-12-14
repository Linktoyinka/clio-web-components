import { LitElement, css, html, nothing, type PropertyDeclarations } from 'lit';
import { repeat } from 'lit/directives/repeat.js';
import { baseStyles, focusRing } from '../../core/shared-styles.js';

export type ToastVariant = 'info' | 'success' | 'error';

export interface ToastOptions {
  variant?: ToastVariant;
  /** Milliseconds before it hides. 0 keeps it until dismissed. Errors default to 0. */
  duration?: number;
  /** Optional single action, e.g. { label: 'View matter', href: '/matters/142' } or an onClick. */
  action?: { label: string; href?: string; onClick?: () => void };
}

export type ToastDismissReason = 'timeout' | 'dismiss' | 'action' | 'api';

export interface ToastDetail {
  id: number;
  message: string;
  variant: ToastVariant;
}

interface ToastItem extends ToastDetail {
  action: ToastOptions['action'];
  duration: number;
  remaining: number;
  startedAt: number;
  timer: number | undefined;
}

let nextId = 0;

const icons: Record<ToastVariant, ReturnType<typeof html>> = {
  info: html`<svg viewBox="0 0 20 20" aria-hidden="true">
    <circle cx="10" cy="10" r="8" fill="currentColor" />
    <path d="M10 9v5" stroke="#fff" stroke-width="1.8" stroke-linecap="round" />
    <circle cx="10" cy="6.25" r="1.1" fill="#fff" />
  </svg>`,
  success: html`<svg viewBox="0 0 20 20" aria-hidden="true">
    <circle cx="10" cy="10" r="8" fill="currentColor" />
    <path
      d="m6.5 10.2 2.3 2.3 4.7-4.9"
      fill="none"
      stroke="#fff"
      stroke-width="1.8"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
  </svg>`,
  error: html`<svg viewBox="0 0 20 20" aria-hidden="true">
    <circle cx="10" cy="10" r="8" fill="currentColor" />
    <path d="M10 5.75v5" stroke="#fff" stroke-width="1.8" stroke-linecap="round" />
    <circle cx="10" cy="13.9" r="1.1" fill="#fff" />
  </svg>`,
};

/**
 * Toast notifications. Put one <clio-toast> in the layout; it is a polite
 * live region, so screen readers announce each message without moving focus.
 *
 * Show messages from script with `toast.show('Matter saved', { variant: 'success' })`,
 * or render them from the server as children (a Rails flash):
 * `<clio-toast><p data-variant="success">Matter saved</p></clio-toast>`.
 *
 * Timers pause while the pointer is over a toast or focus is inside one, so
 * nobody loses a message they are reading or about to act on. Errors stay
 * until dismissed.
 *
 * @tag clio-toast
 * @slot - Server-rendered messages. Each child element becomes a toast; `data-variant` and `data-duration` are read.
 * @csspart region - The live region holding the stack.
 * @csspart toast - Each toast.
 * @fires clio-toast-show - When a toast appears. detail: { id, message, variant }.
 * @fires clio-toast-dismiss - When one goes. detail adds `reason`: timeout, dismiss, action or api.
 * @fires clio-toast-action - When its action is used. detail: { id, message, variant }.
 */
export class ClioToast extends LitElement {
  static override properties: PropertyDeclarations = {
    duration: { type: Number },
    dismissLabel: { type: String, attribute: 'dismiss-label' },
    items: { state: true },
  };

  static override styles = [
    baseStyles,
    css`
      :host {
        position: fixed;
        z-index: var(--clio-z-toast);
        inset-block-end: var(--clio-space-4);
        inset-inline: var(--clio-space-4);
        pointer-events: none;
      }
      @media (min-width: 40rem) {
        :host {
          inset-inline: auto var(--clio-space-6);
          inset-block-end: var(--clio-space-6);
          width: 24rem;
        }
      }
      .region {
        display: flex;
        flex-direction: column;
        gap: var(--clio-space-2);
      }
      .toast {
        pointer-events: auto;
        display: grid;
        grid-template-columns: 20px 1fr auto;
        align-items: start;
        gap: var(--clio-space-3);
        padding: var(--clio-space-3) var(--clio-space-2) var(--clio-space-3) var(--clio-space-4);
        color: var(--clio-color-text);
        background: var(--clio-color-surface);
        border: 1px solid var(--clio-color-border-strong);
        border-radius: var(--clio-radius-md);
        box-shadow: var(--clio-elevation-2);
        font-size: var(--clio-font-size-sm);
        line-height: var(--clio-line-height-sm);
        animation: enter var(--clio-duration-medium) var(--clio-easing-standard);
      }
      @keyframes enter {
        from {
          opacity: 0;
          transform: translateY(8px);
        }
      }
      .icon {
        width: 20px;
        height: 20px;
        margin-top: 0;
        color: var(--clio-color-primary);
      }
      .toast[data-variant='success'] .icon {
        color: var(--clio-color-text-success);
      }
      .toast[data-variant='error'] .icon {
        color: var(--clio-color-text-danger);
      }
      .message {
        align-self: center;
        min-width: 0;
        overflow-wrap: anywhere;
      }
      .actions {
        display: flex;
        align-items: center;
        gap: var(--clio-space-1);
        margin-block: calc(-1 * var(--clio-space-2));
      }
      .action,
      .dismiss {
        display: inline-grid;
        place-items: center;
        min-height: var(--clio-control-height-md);
        padding: 0 var(--clio-space-2);
        font: inherit;
        font-weight: var(--clio-font-weight-semibold);
        color: var(--clio-color-text-link);
        text-decoration: none;
        background: transparent;
        border: 0;
        border-radius: var(--clio-radius-md);
        cursor: pointer;
      }
      .dismiss {
        width: var(--clio-control-height-md);
        padding: 0;
        color: var(--clio-color-text-muted);
      }
      .action:hover,
      .dismiss:hover {
        background: var(--clio-color-surface-hover);
      }
      .action:focus-visible,
      .dismiss:focus-visible {
        ${focusRing}
      }
      ::slotted(*) {
        display: none !important;
      }
    `,
  ];

  /** Default auto-dismiss time in ms for info and success toasts. */
  declare duration: number;
  /** Accessible name for each toast's close button. */
  declare dismissLabel: string;
  declare private items: ToastItem[];

  private paused = false;
  private observer = new MutationObserver(() => this.adoptChildren());

  constructor() {
    super();
    this.duration = 6000;
    this.dismissLabel = 'Dismiss';
    this.items = [];
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.observer.observe(this, { childList: true });
    // Let the empty live region reach the accessibility tree first, or the
    // first message (a flash on page load) may not be announced.
    setTimeout(() => this.adoptChildren(), 150);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.observer.disconnect();
    for (const item of this.items) clearTimeout(item.timer);
  }

  /** Shows a message. Returns its id, for dismiss(id). */
  show(message: string, options: ToastOptions = {}): number {
    const variant = options.variant ?? 'info';
    const duration = options.duration ?? (variant === 'error' ? 0 : this.duration);
    const item: ToastItem = {
      id: ++nextId,
      message,
      variant,
      action: options.action,
      duration,
      remaining: duration,
      startedAt: 0,
      timer: undefined,
    };
    this.items = [...this.items, item];
    if (!this.paused) this.startTimer(item);
    this.emit('clio-toast-show', item);
    return item.id;
  }

  /** Removes a toast. */
  dismiss(id: number, reason: ToastDismissReason = 'api'): void {
    const item = this.items.find((i) => i.id === id);
    if (!item) return;
    clearTimeout(item.timer);
    this.items = this.items.filter((i) => i !== item);
    this.emit('clio-toast-dismiss', item, { reason });
  }

  /** Every toast currently showing. */
  get toasts(): ToastDetail[] {
    return this.items.map(({ id, message, variant }) => ({ id, message, variant }));
  }

  private adoptChildren(): void {
    for (const child of [...this.children]) {
      const message = child.textContent?.trim();
      const variant = (child.getAttribute('data-variant') ?? 'info') as ToastVariant;
      const duration = child.getAttribute('data-duration');
      child.remove();
      if (message) {
        this.show(message, { variant, ...(duration !== null && { duration: Number(duration) }) });
      }
    }
  }

  private startTimer(item: ToastItem): void {
    if (!item.duration) return;
    clearTimeout(item.timer);
    item.startedAt = performance.now();
    item.timer = window.setTimeout(() => this.dismiss(item.id, 'timeout'), item.remaining);
  }

  private pause = (): void => {
    if (this.paused) return;
    this.paused = true;
    const now = performance.now();
    for (const item of this.items) {
      if (!item.timer) continue;
      clearTimeout(item.timer);
      item.timer = undefined;
      item.remaining = Math.max(0, item.remaining - (now - item.startedAt));
    }
  };

  private resume = (): void => {
    // Stay paused while the pointer is still over a toast or focus is in one.
    if (this.matches(':hover') || this.matches(':focus-within')) return;
    if (!this.paused) return;
    this.paused = false;
    for (const item of this.items) this.startTimer(item);
  };

  private onFocusOut = (event: FocusEvent): void => {
    const next = event.relatedTarget as Node | null;
    if (next && (this.contains(next) || this.renderRoot.contains(next))) return;
    // :focus-within still matches during focusout; check after it settles.
    requestAnimationFrame(this.resume);
  };

  private emit(type: string, item: ToastDetail, extra: object = {}): void {
    const { id, message, variant } = item;
    this.dispatchEvent(
      new CustomEvent(type, {
        detail: { id, message, variant, ...extra },
        bubbles: true,
        composed: true,
      }),
    );
  }

  private onAction(item: ToastItem): void {
    this.emit('clio-toast-action', item);
    item.action?.onClick?.();
    this.dismiss(item.id, 'action');
  }

  override render() {
    return html`
      <div
        class="region"
        part="region"
        role="status"
        aria-live="polite"
        @pointerenter=${this.pause}
        @pointerleave=${this.resume}
        @focusin=${this.pause}
        @focusout=${this.onFocusOut}
      >
        ${repeat(
          this.items,
          (i) => i.id,
          (item) => html`
            <div class="toast" part="toast" data-variant=${item.variant}>
              <span class="icon">${icons[item.variant]}</span>
              <span class="message"
                >${item.variant === 'error' ? html`<span class="sr-only">Error: </span>` : nothing}${item.message}</span
              >
              <span class="actions">
                ${
                  item.action
                    ? item.action.href
                      ? html`<a
                          class="action"
                          href=${item.action.href}
                          @click=${() => this.onAction(item)}
                          >${item.action.label}</a
                        >`
                      : html`<button
                          class="action"
                          type="button"
                          @click=${() => this.onAction(item)}
                        >
                          ${item.action.label}
                        </button>`
                    : nothing
                }
                <button
                  class="dismiss"
                  type="button"
                  aria-label=${this.dismissLabel}
                  @click=${() => this.dismiss(item.id, 'dismiss')}
                >
                  <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                    <path
                      d="m4.5 4.5 7 7m0-7-7 7"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="1.6"
                      stroke-linecap="round"
                    />
                  </svg>
                </button>
              </span>
            </div>
          `,
        )}
      </div>
      <slot></slot>
    `;
  }
}
