/**
 * Registers a custom element once. Per-component bundles can be loaded in any
 * order (or twice, by a Rails importmap and a React island on the same page)
 * without throwing "this name has already been used".
 */
export function defineElement(tag: string, ctor: CustomElementConstructor): void {
  if (!customElements.get(tag)) {
    customElements.define(tag, ctor);
  }
}
