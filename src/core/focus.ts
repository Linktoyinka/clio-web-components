/** The element that really has focus, looking inside open shadow roots. */
export function deepActiveElement(root: Document | ShadowRoot = document): Element | null {
  let active = root.activeElement;
  while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
  return active;
}

const FOCUSABLE = [
  'a[href]',
  'area[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  'summary',
  'iframe',
  '[contenteditable=""]',
  '[contenteditable="true"]',
  '[tabindex]',
].join(',');

function isVisible(el: Element): boolean {
  return (el as HTMLElement).checkVisibility?.({ visibilityProperty: true }) ?? true;
}

/**
 * Tab stops in document order across slots and shadow roots. A custom element
 * that delegates focus (our fields and buttons) counts as one stop.
 */
export function tabbables(roots: Iterable<Element>): HTMLElement[] {
  const out: HTMLElement[] = [];
  const visit = (el: Element): void => {
    if (el instanceof HTMLSlotElement) {
      el.assignedElements({ flatten: true }).forEach(visit);
      return;
    }
    if (!isVisible(el) || el.hasAttribute('inert')) return;
    const shadow = el.shadowRoot;
    if (shadow?.delegatesFocus) {
      if (!el.matches(':disabled') && tabbables([...shadow.children]).length) {
        out.push(el as HTMLElement);
      }
      return;
    }
    if (el.matches(FOCUSABLE) && (el as HTMLElement).tabIndex >= 0) out.push(el as HTMLElement);
    const children = shadow ? shadow.children : el.children;
    [...children].forEach(visit);
  };
  [...roots].forEach(visit);
  return out;
}

/** True when `active` is `stop` or sits inside it (light or shadow tree). */
export function containsDeep(stop: Element, active: Element | null): boolean {
  let node: Node | null = active;
  while (node) {
    if (node === stop) return true;
    node = node.parentNode ?? (node instanceof ShadowRoot ? node.host : null);
    if (node instanceof ShadowRoot) node = node.host;
  }
  return false;
}
