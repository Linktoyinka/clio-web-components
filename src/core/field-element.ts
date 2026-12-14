import {
  LitElement,
  css,
  html,
  nothing,
  type PropertyDeclarations,
  type PropertyValues,
  type TemplateResult,
} from 'lit';
import { baseStyles, focusRing } from './shared-styles.js';

type Control = HTMLInputElement | HTMLSelectElement;

/**
 * Shared behaviour for form-associated fields (<clio-text-field>, <clio-select>).
 *
 * - Joins the surrounding <form> through ElementInternals: the value is sent
 *   in FormData under `name`, and the browser's own constraint validation
 *   (required, pattern, type=email ...) runs against the inner control.
 * - `error` is for server-side messages (a Rails model error). It makes the
 *   field invalid until the user edits it.
 * - Client-side errors show once the user has changed the field or tried to
 *   submit, never while they are still typing their first value.
 */
export abstract class ClioFieldElement extends LitElement {
  static formAssociated = true;

  static override shadowRootOptions: ShadowRootInit = {
    ...LitElement.shadowRootOptions,
    delegatesFocus: true,
  };

  static override properties: PropertyDeclarations = {
    label: { type: String },
    hint: { type: String },
    error: { type: String, reflect: true },
    name: { type: String, reflect: true },
    value: { type: String },
    required: { type: Boolean, reflect: true },
    disabled: { type: Boolean, reflect: true },
    showError: { state: true },
  };

  static override styles = [
    baseStyles,
    css`
      :host {
        display: block;
        color: var(--clio-color-text);
      }
      .field {
        display: grid;
        gap: var(--clio-space-1);
      }
      label {
        font-size: var(--clio-font-size-sm);
        line-height: var(--clio-line-height-sm);
        font-weight: var(--clio-font-weight-medium);
        color: var(--clio-color-text);
        justify-self: start;
      }
      .required {
        color: var(--clio-color-text-danger);
        margin-inline-start: 2px;
      }
      .hint,
      .error {
        margin: 0;
        font-size: var(--clio-font-size-sm);
        line-height: var(--clio-line-height-sm);
      }
      .hint {
        color: var(--clio-color-text-muted);
      }
      .error {
        display: flex;
        gap: var(--clio-space-1);
        align-items: flex-start;
        color: var(--clio-color-text-danger);
      }
      .error svg {
        flex: none;
        margin-top: 2px;
      }
      .control {
        width: 100%;
        min-height: var(--clio-control-height-md);
        margin: 0;
        padding: 0 var(--clio-space-3);
        font: inherit;
        font-size: var(--clio-font-size-md);
        line-height: var(--clio-line-height-md);
        color: var(--clio-color-text);
        background: var(--clio-color-surface);
        border: 1px solid var(--clio-color-border-control);
        border-radius: var(--clio-radius-md);
        transition: border-color var(--clio-duration-fast) var(--clio-easing-standard);
      }
      .control:hover:not(:disabled) {
        border-color: var(--clio-color-text-muted);
      }
      .control:focus-visible,
      .control:focus {
        border-color: var(--clio-color-primary);
        ${focusRing}
      }
      .control[aria-invalid='true'] {
        border-color: var(--clio-color-danger);
      }
      .control:disabled {
        color: var(--clio-color-on-disabled);
        background: var(--clio-color-disabled);
        border-color: var(--clio-color-border-strong);
        cursor: not-allowed;
      }
      .control::placeholder {
        color: var(--clio-color-text-muted);
        opacity: 1;
      }
    `,
  ];

  declare label: string;
  declare hint: string;
  declare error: string;
  declare name: string;
  declare value: string;
  declare required: boolean;
  declare disabled: boolean;
  declare protected showError: boolean;

  protected readonly internals: ElementInternals;
  protected defaultValue = '';

  constructor() {
    super();
    this.internals = this.attachInternals();
    this.label = '';
    this.hint = '';
    this.error = '';
    this.name = '';
    this.value = '';
    this.required = false;
    this.disabled = false;
    this.showError = false;
    this.addEventListener('invalid', this.onInvalid);
  }

  /** The native input or select inside the shadow root. */
  protected abstract get control(): Control | null;

  override connectedCallback(): void {
    super.connectedCallback();
    this.defaultValue = this.getAttribute('value') ?? '';
  }

  // Form-associated custom element API, mirroring native controls.
  get form(): HTMLFormElement | null {
    return this.internals.form;
  }
  get validity(): ValidityState {
    return this.internals.validity;
  }
  get validationMessage(): string {
    return this.internals.validationMessage;
  }
  get willValidate(): boolean {
    return this.internals.willValidate;
  }
  checkValidity(): boolean {
    return this.internals.checkValidity();
  }
  reportValidity(): boolean {
    return this.internals.reportValidity();
  }

  formResetCallback(): void {
    this.value = this.defaultValue;
    this.error = '';
    this.showError = false;
  }

  formStateRestoreCallback(state: string | File | FormData | null): void {
    if (typeof state === 'string') this.value = state;
  }

  protected override updated(changed: PropertyValues<this>): void {
    super.updated(changed);
    this.syncFormState();
  }

  protected syncFormState(): void {
    const control = this.control;
    if (!control) return;
    this.internals.setFormValue(this.value);
    if (this.error) {
      this.internals.setValidity({ customError: true }, this.error, control);
    } else if (!control.validity.valid) {
      this.internals.setValidity(control.validity, control.validationMessage, control);
    } else {
      this.internals.setValidity({});
    }
  }

  /** Call from the control's input handler. */
  protected handleInput(next: string): void {
    this.value = next;
    // A server error describes the old value; once edited it no longer applies.
    if (this.error) this.error = '';
  }

  /** `change` does not cross the shadow boundary, so re-dispatch it from the host. */
  protected handleChange(): void {
    this.showError = true;
    this.dispatchEvent(new Event('change', { bubbles: true }));
  }

  private onInvalid = (event: Event): void => {
    // Show our inline message instead of the browser bubble, and move focus
    // to the first invalid field ourselves (the browser would otherwise skip it).
    event.preventDefault();
    this.showError = true;
    const form = this.form;
    const firstInvalid = form
      ? [...form.elements].find((el) => el.localName !== 'fieldset' && el.matches(':invalid'))
      : this;
    if (firstInvalid === this) this.focus();
  };

  protected get errorText(): string {
    if (this.error) return this.error;
    if (this.showError && this.control && !this.control.validity.valid) {
      return this.control.validationMessage;
    }
    return '';
  }

  protected describedBy(): string | typeof nothing {
    const ids = [this.hint ? 'hint' : '', this.errorText ? 'error' : ''].filter(Boolean);
    return ids.length ? ids.join(' ') : nothing;
  }

  /** Label, hint, control and error, in the order a screen reader should meet them. */
  protected renderField(control: TemplateResult): TemplateResult {
    const message = this.errorText;
    return html`
      <div class="field" part="base">
        <label for="control" part="label"
          >${this.label}${
            this.required ? html`<span class="required" aria-hidden="true">*</span>` : nothing
          }</label
        >
        ${this.hint ? html`<p id="hint" class="hint" part="hint">${this.hint}</p>` : nothing}
        ${control}
        ${
          message
            ? html`<p id="error" class="error" part="error">
                <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                  <circle cx="8" cy="8" r="7" fill="currentColor" />
                  <path d="M8 4.5v4.25" stroke="#fff" stroke-width="1.6" stroke-linecap="round" />
                  <circle cx="8" cy="11.25" r="0.95" fill="#fff" /></svg
                ><span>${message}</span>
              </p>`
            : nothing
        }
      </div>
    `;
  }
}
