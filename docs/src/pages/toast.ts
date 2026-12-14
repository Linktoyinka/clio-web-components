import '../shell';
import '../../../src/components/button/index';
import '../../../src/components/toast/index';
import type { ClioToast } from '../../../src/components/toast/index';

const toaster = document.querySelector<ClioToast>('#toaster');

document.querySelector('#toast-success')?.addEventListener('click', () => {
  toaster?.show('0.4 h added to 00142-Henderson', { variant: 'success' });
});
document.querySelector('#toast-action')?.addEventListener('click', () => {
  toaster?.show('00098-Tremblay closed', {
    action: {
      label: 'Undo',
      onClick: () => toaster.show('00098-Tremblay reopened', { variant: 'success' }),
    },
  });
});
document.querySelector('#toast-error')?.addEventListener('click', () => {
  toaster?.show('Could not sync 3 bills with QuickBooks Online. Try again in a few minutes.', {
    variant: 'error',
  });
});
