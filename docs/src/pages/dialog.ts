import '../shell';
import { field } from '../form-data';
import '../../../src/components/button/index';
import '../../../src/components/dialog/index';
import '../../../src/components/text-field/index';
import type { ClioDialog } from '../../../src/components/dialog/index';

const noteDialog = document.querySelector<ClioDialog>('#note-dialog');
const noteForm = document.querySelector<HTMLFormElement>('#note-form');
const noteResult = document.querySelector('#note-result');
const noteWarning = document.querySelector('#note-warning');
let dirty = false;
let warned = false;

function resetNote(): void {
  dirty = false;
  warned = false;
  if (noteWarning) noteWarning.textContent = '';
}

document.querySelector('#open-note')?.addEventListener('click', () => {
  noteForm?.reset();
  resetNote();
  noteDialog?.show();
});
noteForm?.addEventListener('input', () => {
  dirty = true;
});
// Unsaved text: the first Escape or close explains, the second discards.
noteDialog?.addEventListener('clio-request-close', (event) => {
  if (!dirty || warned) return;
  event.preventDefault();
  warned = true;
  if (noteWarning) noteWarning.textContent = 'This note is not saved. Close again to discard it.';
});
noteForm?.addEventListener('submit', (event) => {
  event.preventDefault();
  const subject = field(new FormData(noteForm), 'note[subject]');
  noteDialog?.close('saved');
  if (noteResult) noteResult.textContent = `Note “${subject}” saved.`;
});
noteDialog?.addEventListener('clio-close', resetNote);

const closeDialog = document.querySelector<ClioDialog>('#close-dialog');
const closeResult = document.querySelector('#close-result');
document.querySelector('#open-close')?.addEventListener('click', () => closeDialog?.show());
closeDialog?.addEventListener('clio-close', (event) => {
  const { returnValue } = (event as CustomEvent<{ returnValue: string }>).detail;
  if (closeResult) {
    closeResult.textContent =
      returnValue === 'close' ? '00098-Tremblay closed.' : '00098-Tremblay is still open.';
  }
});
