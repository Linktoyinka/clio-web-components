import tokensCss from '../src/tokens/tokens.css?inline';
import type { LitElement } from 'lit';

let tokensLoaded = false;

/** Renders markup into a fresh container and waits for every Lit element in it. */
export async function fixture<T extends Element = HTMLElement>(
  markup: string,
): Promise<{ root: HTMLElement; el: T }> {
  if (!tokensLoaded) {
    const style = document.createElement('style');
    style.textContent = tokensCss;
    document.head.append(style);
    tokensLoaded = true;
  }
  const root = document.createElement('div');
  root.innerHTML = markup;
  document.body.replaceChildren(root);
  await settle(root);
  return { root, el: root.firstElementChild as T };
}

/** Waits for pending Lit renders under root. */
export async function settle(root: ParentNode = document.body): Promise<void> {
  const els = [...root.querySelectorAll('*')].filter((n): n is LitElement => 'updateComplete' in n);
  await Promise.all(els.map((n) => n.updateComplete));
}

export function shadow<T extends Element = HTMLElement>(host: Element, selector: string): T {
  const found = host.shadowRoot?.querySelector<T>(selector);
  if (!found) throw new Error(`${selector} not found in ${host.localName}`);
  return found;
}

/** Captures the next submit and returns its FormData, cancelling the navigation. */
export function nextSubmit(
  form: HTMLFormElement,
): Promise<{ data: FormData; submitter: HTMLElement | null }> {
  return new Promise((resolve) => {
    form.addEventListener(
      'submit',
      (event) => {
        event.preventDefault();
        resolve({ data: new FormData(form, event.submitter), submitter: event.submitter });
      },
      { once: true },
    );
  });
}
