import { css, html, nothing, type PropertyDeclarations } from 'lit';
import { live } from 'lit/directives/live.js';
import { ClioFieldElement } from '../../core/field-element.js';

export type TextFieldType =
  'text' | 'email' | 'tel' | 'url' | 'password' | 'search' | 'number' | 'date';

/**
 * A labelled single-line text input that submits with a plain HTML form.
 *
 * @tag clio-text-field
 * @csspart base - The wrapper around label, hint, input and error.
 * @csspart label - The visible label.
 * @csspart hint - The hint text under the label.
 * @csspart input - The native input.
 * @csspart error - The error message.
 * @fires input - On every keystroke, like a native input.
 * @fires change - When the value is committed (blur after editing, or Enter).
 */
export class ClioTextField extends ClioFieldElement {
  static override properties: PropertyDeclarations = {
    type: { type: String },
    placeholder: { type: String },
    autocomplete: { type: String },
    inputmode: { type: String },
    pattern: { type: String },
    minlength: { type: Number },
    maxlength: { type: Number },
    min: { type: String },
    max: { type: String },
    readonly: { type: Boolean, reflect: true },
  };

  static override styles = [
    ...ClioFieldElement.styles,
    css`
      input[readonly] {
        background: var(--clio-color-surface-sunken);
      }
    `,
  ];

  /** Input type. Only text-like types are supported. */
  declare type: TextFieldType;
  declare placeholder: string;
  declare autocomplete: string;
  declare inputmode: string;
  /** Regular expression the value must match, as on a native input. */
  declare pattern: string;
  declare minlength: number | undefined;
  declare maxlength: number | undefined;
  declare min: string;
  declare max: string;
  declare readonly: boolean;

  constructor() {
    super();
    this.type = 'text';
    this.placeholder = '';
    this.autocomplete = '';
    this.inputmode = '';
    this.pattern = '';
    this.min = '';
    this.max = '';
    this.readonly = false;
  }

  protected get control(): HTMLInputElement | null {
    return this.renderRoot.querySelector('input');
  }

  /** Selects the whole value, like HTMLInputElement.select(). */
  select(): void {
    this.control?.select();
  }

  override render() {
    const invalid = Boolean(this.errorText);
    return this.renderField(html`
      <input
        id="control"
        class="control"
        part="input"
        type=${this.type}
        .value=${live(this.value)}
        ?required=${this.required}
        ?disabled=${this.disabled}
        ?readonly=${this.readonly}
        placeholder=${this.placeholder || nothing}
        autocomplete=${this.autocomplete || nothing}
        inputmode=${this.inputmode || nothing}
        pattern=${this.pattern || nothing}
        minlength=${this.minlength ?? nothing}
        maxlength=${this.maxlength ?? nothing}
        min=${this.min || nothing}
        max=${this.max || nothing}
        aria-invalid=${invalid ? 'true' : nothing}
        aria-describedby=${this.describedBy()}
        @input=${(e: Event) => this.handleInput((e.target as HTMLInputElement).value)}
        @change=${() => this.handleChange()}
      />
    `);
  }
}
