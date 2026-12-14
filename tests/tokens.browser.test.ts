import { LitElement, css, html } from 'lit';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import tokensCss from '../src/tokens/tokens.css?inline';
import { defineElement } from '../src/core/define';

/** A throwaway element that paints itself with tokens, like the real components will. */
class TokenProbe extends LitElement {
  static override styles = css`
    :host {
      display: block;
      color: var(--clio-color-on-primary);
      background: var(--clio-color-primary);
      border-radius: var(--clio-radius-md);
      padding: var(--clio-space-2) var(--clio-space-4);
      font-family: var(--clio-font-sans);
    }
  `;
  override render() {
    return html`<slot></slot>`;
  }
}

beforeAll(() => {
  const style = document.createElement('style');
  style.textContent = tokensCss;
  document.head.append(style);
  defineElement('clio-token-probe', TokenProbe);
});

afterEach(() => {
  document.body.replaceChildren();
});

async function mount(attrs = ''): Promise<TokenProbe> {
  document.body.insertAdjacentHTML(
    'beforeend',
    `<div ${attrs}><clio-token-probe>00142-Henderson</clio-token-probe></div>`,
  );
  const el = document.querySelector<TokenProbe>('clio-token-probe')!;
  await el.updateComplete;
  return el;
}

describe('tokens in a real browser', () => {
  it('parses: every token resolves to a value on :root', () => {
    const rootStyle = getComputedStyle(document.documentElement);
    expect(rootStyle.getPropertyValue('--clio-color-primary').trim()).toBe('#1a56ff');
    expect(rootStyle.getPropertyValue('--clio-radius-md').trim()).toBe('8px');
  });

  it('crosses the shadow boundary into a component', async () => {
    const el = await mount();
    const style = getComputedStyle(el);
    expect(style.backgroundColor).toBe('rgb(26, 86, 255)');
    expect(style.borderTopLeftRadius).toBe('8px');
    expect(style.paddingLeft).toBe('16px');
  });

  it('lets a host page re-theme with plain CSS, no rebuild', async () => {
    const el = await mount('style="--clio-color-primary: #0b6e4f"');
    expect(getComputedStyle(el).backgroundColor).toBe('rgb(11, 110, 79)');
  });

  it('registers an element name only once', () => {
    class Other extends HTMLElement {}
    expect(() => defineElement('clio-token-probe', Other)).not.toThrow();
    expect(customElements.get('clio-token-probe')).toBe(TokenProbe);
  });
});
