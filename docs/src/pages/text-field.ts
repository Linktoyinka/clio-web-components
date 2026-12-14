import '../shell';
import '../../../src/components/button/index';
import '../../../src/components/text-field/index';

const form = document.querySelector<HTMLFormElement>('#validation-form');
const result = document.querySelector('#validation-result');
form?.addEventListener('submit', (event) => {
  event.preventDefault();
  if (result) result.textContent = 'Valid. This form would now submit.';
});
form?.addEventListener('input', () => {
  if (result) result.textContent = '';
});
