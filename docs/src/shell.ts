// Shared by every docs page: font, styles and the small-screen menu.
import './fonts';
import './styles.css';

const button = document.querySelector<HTMLButtonElement>('.menu-button');
const nav = document.getElementById('site-nav');
if (button && nav) {
  button.addEventListener('click', () => {
    const open = button.getAttribute('aria-expanded') !== 'true';
    button.setAttribute('aria-expanded', String(open));
    nav.toggleAttribute('data-open', open);
  });
}
