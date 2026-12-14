import { css } from 'lit';

/** Reset and helpers every component shares. Values come from tokens.css. */
export const baseStyles = css`
  :host {
    box-sizing: border-box;
    font-family: var(--clio-font-sans);
    -webkit-font-smoothing: antialiased;
  }
  :host([hidden]) {
    display: none !important;
  }
  *,
  *::before,
  *::after {
    box-sizing: inherit;
  }
  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
    border: 0;
  }
`;

/**
 * The focus ring is a box-shadow so it follows the radius. The transparent
 * outline keeps a visible ring in Windows High Contrast, where shadows are dropped.
 */
export const focusRing = css`
  outline: var(--clio-focus-ring-width) solid transparent;
  outline-offset: var(--clio-focus-ring-offset);
  box-shadow: var(--clio-focus-ring);
`;
