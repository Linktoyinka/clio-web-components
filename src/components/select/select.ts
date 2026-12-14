import { css, html, nothing, type PropertyDeclarations, type TemplateResult } from 'lit';
import { ClioFieldElement } from '../../core/field-element.js';

interface OptionData {
  value: string;
  label: string;
  disabled: boolean;
  selected: boolean;
}
interface GroupData {
  label: string;
  options: OptionData[];
}
type Entry = OptionData | GroupData;

const isGroup = (entry: Entry): entry is GroupData => 'options' in entry;

function readOption(option: HTMLOptionElement): OptionData {
  return {
    value: option.getAttribute('value') ?? option.textContent?.trim() ?? '',
    label: option.label || option.textContent?.trim() || '',
    disabled: option.disabled,
    selected: option.hasAttribute('selected'),
  };
}

/**
 * A labelled native select. Options are ordinary <option> and <optgroup>
 * children, so Rails helpers such as `options_for_select` render straight into it.
 *
 * @tag clio-select
 * @slot - <option> and <optgroup> elements. They are read, not displayed.
 * @csspart base - The wrapper around label, hint, select and error.
 * @csspart label - The visible label.
 * @csspart hint - The hint text under the label.
 * @csspart select - The native select.
 * @csspart error - The error message.
 * @fires input - When the selection changes.
 * @fires change - When the selection changes.
 */
export class ClioSelect extends ClioFieldElement {
  static override properties: PropertyDeclarations = {
    placeholder: { type: String },
    entries: { state: true },
  };

  static override styles = [
    ...ClioFieldElement.styles,
    css`
      .wrap {
        position: relative;
      }
      select.control {
        appearance: none;
        padding-inline-end: var(--clio-space-10);
        cursor: pointer;
        text-overflow: ellipsis;
      }
      .chevron {
        position: absolute;
        inset-inline-end: var(--clio-space-3);
        top: 50%;
        translate: 0 -50%;
        pointer-events: none;
        color: var(--clio-color-text-muted);
      }
    `,
  ];

  /** Text for an empty first option, e.g. "Choose a practice area". Its value is "". */
  declare placeholder: string;
  declare private entries: Entry[];

  private observer = new MutationObserver(() => this.readEntries());
  /** True once value comes from the page or the user rather than <option selected>. */
  private valueSet = false;
  private derivedValue: string | null = null;

  constructor() {
    super();
    this.placeholder = '';
    this.entries = [];
  }

  override connectedCallback(): void {
    this.valueSet = this.hasAttribute('value');
    super.connectedCallback();
    this.readEntries();
    this.observer.observe(this, {
      childList: true,
      subtree: true,
      attributes: true,
      characterData: true,
    });
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.observer.disconnect();
  }

  override formResetCallback(): void {
    super.formResetCallback();
    if (!this.hasAttribute('value')) this.value = this.initialValue();
  }

  protected get control(): HTMLSelectElement | null {
    return this.renderRoot.querySelector('select');
  }

  /** All options, flattened, as { value, label, disabled }. */
  get options(): ReadonlyArray<Omit<OptionData, 'selected'>> {
    return this.flat().map(({ value, label, disabled }) => ({ value, label, disabled }));
  }

  private flat(): OptionData[] {
    return this.entries.flatMap((e) => (isGroup(e) ? e.options : [e]));
  }

  private readEntries(): void {
    const entries: Entry[] = [];
    for (const child of Array.from(this.children)) {
      if (child instanceof HTMLOptionElement) entries.push(readOption(child));
      if (child instanceof HTMLOptGroupElement) {
        entries.push({
          label: child.label,
          options: Array.from(child.querySelectorAll('option'), readOption),
        });
      }
    }
    this.entries = entries;
    const known =
      this.value === ''
        ? Boolean(this.placeholder)
        : this.flat().some((o) => o.value === this.value);
    if (!this.valueSet || !known) {
      this.value = this.derivedValue = this.initialValue();
      if (!this.valueSet) this.defaultValue = this.value;
    }
  }

  /** Same rule as a native select: the option marked selected, else the first one. */
  private initialValue(): string {
    const options = this.flat();
    const marked = options.find((o) => o.selected);
    if (marked) return marked.value;
    if (this.placeholder) return '';
    return options.find((o) => !o.disabled)?.value ?? '';
  }

  override willUpdate(changed: Map<PropertyKey, unknown>): void {
    super.willUpdate(changed);
    // Once the page or the user sets value, stop deriving it from the
    // <option selected> markup (which is what Rails' options_for_select emits).
    if (changed.has('value') && this.value !== this.derivedValue) this.valueSet = true;
  }

  private renderOption(o: OptionData): TemplateResult {
    return html`<option
      value=${o.value}
      ?disabled=${o.disabled}
      ?selected=${o.value === this.value}
    >
      ${o.label}
    </option>`;
  }

  override render() {
    const invalid = Boolean(this.errorText);
    return this.renderField(html`
      <div class="wrap">
        <select
          id="control"
          class="control"
          part="select"
          ?required=${this.required}
          ?disabled=${this.disabled}
          aria-invalid=${invalid ? 'true' : nothing}
          aria-describedby=${this.describedBy()}
          @input=${(e: Event) => this.handleInput((e.target as HTMLSelectElement).value)}
          @change=${() => this.handleChange()}
        >
          ${
            this.placeholder
              ? html`<option value="" ?selected=${this.value === ''}>${this.placeholder}</option>`
              : nothing
          }
          ${this.entries.map((e) =>
            isGroup(e)
              ? html`<optgroup label=${e.label}>
                  ${e.options.map((o) => this.renderOption(o))}
                </optgroup>`
              : this.renderOption(e),
          )}
        </select>
        <svg class="chevron" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
          <path
            d="m4 6 4 4 4-4"
            fill="none"
            stroke="currentColor"
            stroke-width="1.6"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      </div>
    `);
  }

  protected override updated(changed: Map<PropertyKey, unknown>): void {
    // Keep the native select in step when value is set from outside.
    const control = this.control;
    if (control && control.value !== this.value) control.value = this.value;
    super.updated(changed as never);
  }
}
