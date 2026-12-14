/**
 * Clio Web Components: full bundle entry.
 *
 * Import this once to register every element, or import a single component
 * entry (e.g. `clio-web-components/button`) to register only what a page uses.
 * Load `tokens.css` alongside it; components read their colours, type and
 * spacing from those custom properties.
 */
export { defineElement } from './core/define.js';
export const VERSION = '0.1.0';
