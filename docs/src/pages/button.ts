import '../shell';
import { field } from '../form-data';
import '../../../src/components/button/index';
import '../../../src/components/text-field/index';
import type { ClioButton } from '../../../src/components/button/index';

const send = document.querySelector<ClioButton>('#send-bill');
const status = document.querySelector('#send-status');
send?.addEventListener('click', () => {
  send.loading = true;
  if (status) status.textContent = '';
  setTimeout(() => {
    send.loading = false;
    if (status) status.textContent = 'Bill BL-2291 sent to Okafor Dental Professional Corp.';
  }, 1600);
});

const form = document.querySelector<HTMLFormElement>('#button-form');
const result = document.querySelector('#button-form-result');
form?.addEventListener('submit', (event) => {
  event.preventDefault();
  const data = new FormData(form, event.submitter);
  if (result) {
    result.textContent = `Submitted: contact[name]=${field(data, 'contact[name]')}, commit=${field(data, 'commit')}`;
  }
});
