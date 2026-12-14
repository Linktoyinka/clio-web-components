import '../shell';
import '../../../src/components/select/index';
import type { ClioSelect } from '../../../src/components/select/index';

const billing = document.querySelector<ClioSelect>('#billing-select');
const result = document.querySelector('#billing-result');
billing?.addEventListener('change', () => {
  const label = billing.options.find((o) => o.value === billing.value)?.label ?? billing.value;
  if (result) result.textContent = `Billing: ${label}`;
});
