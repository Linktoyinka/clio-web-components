import { LitElement, css, html, nothing, type PropertyDeclarations } from 'lit';
import { baseStyles, focusRing } from '../../core/shared-styles.js';

export type ButtonVariant = 'primary' | 'secondary' | 'danger';
export type ButtonSize = 'sm' | 'md';
export type ButtonType = 'button' | 'submit' | 'reset';

/**
 * Clio's button. Renders a real <button> (or an <a> when `href` is set), so
 * keyboard, focus and screen reader behaviour come from the platform.
 *
 * It is form-associated: `type="submit"` submits the surrounding form and
 * sends `name`/`value` as the submitter, exactly like a native submit button.
 *
 * @tag clio-button
 * @slot - The label.
 * @slot icon - An optional leading icon (inline SVG, aria-hidden).
 * @csspart control - The native button or link.
 */
export class ClioButton extends LitElement {
  static formAssociated = true;

  static override shadowRootOptions: ShadowRootInit = {
    ...LitElement.shadowRootOptions,
    delegatesFocus: true,
  };

  static override properties: PropertyDeclarations = {
    variant: { type: String, reflect: true },
    size: { type: String, reflect: true },
    type: { type: String },
    name: { type: String },
    value: { type: String },
    href: { type: String },
    target: { type: String },
    rel: { type: String },
    download: { type: String },
    disabled: { type: Boolean, reflect: true },
    loading: { type: Boolean, reflect: true },
    loadingLabel: { type: String, attribute: 'loading-label' },
  };

  static override styles = [
    baseStyles,
    css`
      :host {
        display: inline-flex;
        vertical-align: middle;
      }
      .control {
        position: relative;
        display: inline-flex;
        flex: 1;
        align-items: center;
        justify-content: center;
        gap: var(--clio-space-2);
        min-height: var(--clio-control-height-md);
        margin: 0;
        padding: 0 var(--clio-space-4);
        font: inherit;
        font-size: var(--clio-font-size-sm);
        line-height: var(--clio-line-height-sm);
        font-weight: var(--clio-font-weight-medium);
        white-space: nowrap;
        text-decoration: none;
        color: var(--clio-color-on-primary);
        background: var(--clio-color-primary);
        border: 1px solid transparent;
        border-radius: var(--clio-radius-md);
        cursor: pointer;
        user-select: none;
        transition:
          background-color var(--clio-duration-fast) var(--clio-easing-standard),
          border-color var(--clio-duration-fast) var(--clio-easing-standard);
      }
      :host([size='sm']) .control {
        min-height: var(--clio-control-height-sm);
        padding: 0 var(--clio-space-3);
      }
      .control:hover {
        background: var(--clio-color-primary-hover);
      }
      .control:active {
        background: var(--clio-color-primary-active);
      }
      .control:focus-visible {
        ${focusRing}
      }

      :host([variant='secondary']) .control {
        color: var(--clio-color-text);
        background: var(--clio-color-surface);
        border-color: var(--clio-color-border-control);
      }
      :host([variant='secondary']) .control:hover {
        background: var(--clio-color-surface-hover);
      }
      :host([variant='secondary']) .control:active {
        background: var(--clio-color-border);
      }

      :host([variant='danger']) .control {
        color: var(--clio-color-on-danger);
        background: var(--clio-color-danger);
      }
      :host([variant='danger']) .control:hover,
      :host([variant='danger']) .control:active {
        background: var(--clio-color-danger-hover);
      }

      .control:disabled,
      .control[aria-disabled='true'] {
        cursor: not-allowed;
      }
      .control:disabled,
      a.control[aria-disabled='true'] {
        color: var(--clio-color-on-disabled);
        background: var(--clio-color-disabled);
        border-color: transparent;
      }
      :host([loading]) .control {
        cursor: progress;
      }

      ::slotted(svg),
      .spinner {
        flex: none;
        width: 16px;
        height: 16px;
      }
      .spinner {
        animation: spin 0.8s linear infinite;
      }
      @keyframes spin {
        to {
          transform: rotate(1turn);
        }
      }
      @media (prefers-reduced-motion: reduce) {
        .spinner {
          animation-duration: 2.4s;
        }
      }
    `,
  ];

  /** Visual weight. Use one primary action per view; danger only for destructive actions. */
  declare variant: ButtonVariant;
  declare size: ButtonSize;
  /** Form behaviour. Defaults to "button" so it never submits a form by accident. */
  declare type: ButtonType;
  /** Sent with the form data when this button submits it. */
  declare name: string;
  declare value: string;
  /** Renders a link styled as a button. */
  declare href: string;
  declare target: string;
  declare rel: string;
  declare download: string | undefined;
  declare disabled: boolean;
  /** Shows a spinner, keeps focus, and ignores clicks until cleared. */
  declare loading: boolean;
  /** Announced with the label while loading. */
  declare loadingLabel: string;

  private readonly internals: ElementInternals;

  constructor() {
    super();
    this.internals = this.attachInternals();
    this.variant = 'primary';
    this.size = 'md';
    this.type = 'button';
    this.name = '';
    this.value = '';
    this.href = '';
    this.target = '';
    this.rel = '';
    this.disabled = false;
    this.loading = false;
    this.loadingLabel = 'Loading';
    // Capture at the host so page listeners never see a click on an inert button.
    this.addEventListener('click', this.guardClick, { capture: true });
    // Handled on the host so el.click() from script works like a native button.
    this.addEventListener('click', this.onClick);
  }

  get form(): HTMLFormElement | null {
    return this.internals.form;
  }

  private get inert_(): boolean {
    return this.isDisabled || this.loading;
  }

  /**
   * Disabled itself or by a disabled <fieldset>. Reads the property and the
   * DOM rather than :disabled, because render() runs before Lit reflects the
   * attribute, so :disabled can still describe the previous state.
   */
  private get isDisabled(): boolean {
    return this.disabled || this.closest('fieldset:disabled') !== null;
  }

  formDisabledCallback(): void {
    // Called for the element's own attribute and for an ancestor fieldset,
    // sometimes in the middle of an update; schedule a fresh render after it.
    queueMicrotask(() => this.requestUpdate());
  }

  private guardClick = (event: MouseEvent): void => {
    if (this.inert_) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  };

  private onClick = (event: MouseEvent): void => {
    if (this.href || this.inert_ || event.defaultPrevented) return;
    const form = this.form;
    if (!form || this.type === 'button') return;
    if (this.type === 'reset') {
      form.reset();
      return;
    }
    // A temporary native submit button gives the browser a real submitter:
    // constraint validation runs, `submit` fires with event.submitter, and
    // name/value land in FormData. requestSubmit(this) would throw, because
    // the host is not a submit button.
    const proxy = document.createElement('button');
    proxy.type = 'submit';
    proxy.hidden = true;
    if (this.name) {
      proxy.name = this.name;
      proxy.value = this.value;
    }
    form.append(proxy);
    proxy.click();
    proxy.remove();
  };

  private renderContent() {
    return html`
      ${
        this.loading
          ? html`<svg class="spinner" viewBox="0 0 16 16" aria-hidden="true">
              <circle
                cx="8"
                cy="8"
                r="6"
                fill="none"
                stroke="currentColor"
                stroke-opacity="0.3"
                stroke-width="2"
              />
              <path
                d="M14 8a6 6 0 0 0-6-6"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
              />
            </svg>`
          : html`<slot name="icon"></slot>`
      }
      <slot></slot>
      ${this.loading ? html`<span class="sr-only">, ${this.loadingLabel}</span>` : nothing}
    `;
  }

  override render() {
    if (this.href) {
      const off = this.isDisabled;
      return html`<a
        class="control"
        part="control"
        href=${off ? nothing : this.href}
        target=${this.target || nothing}
        rel=${this.rel || (this.target === '_blank' ? 'noopener' : nothing)}
        download=${this.download ?? nothing}
        role=${off ? 'link' : nothing}
        aria-disabled=${off || this.loading ? 'true' : nothing}
        tabindex=${off ? '0' : nothing}
        >${this.renderContent()}</a
      >`;
    }
    return html`<button
      class="control"
      part="control"
      type="button"
      ?disabled=${this.isDisabled}
      aria-disabled=${this.loading ? 'true' : nothing}
    >
      ${this.renderContent()}
    </button>`;
  }
}
