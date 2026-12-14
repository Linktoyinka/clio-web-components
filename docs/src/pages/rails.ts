import '../shell';
import '../../../src/components/button/index';
import '../../../src/components/select/index';
import '../../../src/components/text-field/index';
import type { ClioTextField } from '../../../src/components/text-field/index';
import { toRailsParams } from '../rails-params';

const form = document.querySelector<HTMLFormElement>('#matter-form');
const output = document.querySelector<HTMLElement>('#params');

// The form posts natively; a static site has no Rails to receive it, so show
// the params hash Rails would build from exactly the same FormData.
form?.addEventListener('submit', (event) => {
  event.preventDefault();
  if (output) output.textContent = toRailsParams(new FormData(form, event.submitter));
});

document.querySelector('#server-error')?.addEventListener('click', () => {
  const client = form?.querySelector<ClioTextField>('clio-text-field[name="matter[client_name]"]');
  if (!client) return;
  client.value = 'Henderson Estate';
  client.error = 'Client must match an existing contact';
  client.focus();
});
