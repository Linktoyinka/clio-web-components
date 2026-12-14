import { afterEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { fixture, settle } from '../../../tests/fixture';
import { deepActiveElement } from '../../core/focus';
import '../button/index';
import '../text-field/index';
import './index';
import type { ClioDialog } from './dialog';

const markup = `
  <button id="opener" type="button">New matter</button>
  <clio-dialog label="New matter">
    <span slot="description">Matters group time, bills and documents for one piece of work.</span>
    <form id="matter-form">
      <clio-text-field label="Client" name="client" required></clio-text-field>
      <clio-text-field label="Description" name="description"></clio-text-field>
    </form>
    <clio-button slot="footer" variant="secondary" data-dialog-close value="cancel">Cancel</clio-button>
    <clio-button slot="footer" type="submit" form="matter-form">Save matter</clio-button>
  </clio-dialog>`;

async function openDialog(extra = '') {
  const { root } = await fixture(markup.replace('<clio-dialog', `<clio-dialog ${extra}`));
  const dialog = root.querySelector<ClioDialog>('clio-dialog')!;
  const opener = root.querySelector<HTMLButtonElement>('#opener')!;
  opener.addEventListener('click', () => dialog.show());
  await userEvent.click(page.getByRole('button', { name: 'New matter' }));
  await settle();
  return { dialog, opener, root };
}

/** Text of the focused control, climbing out of a component's shadow root if needed. */
const activeText = (): string => {
  let el = deepActiveElement();
  while (el && !el.textContent?.trim()) {
    const root = el.getRootNode();
    el = root instanceof ShadowRoot ? root.host : null;
  }
  return el?.textContent?.trim() ?? '';
};

const activeLabel = () => {
  const el = deepActiveElement();
  return el?.getAttribute('aria-label') ?? el?.closest('clio-dialog') ?? el?.textContent;
};

afterEach(() => {
  document.querySelectorAll<ClioDialog>('clio-dialog').forEach((d) => d.close());
});

describe('<clio-dialog>', () => {
  it('opens as a modal dialog named by its heading and described by its description', async () => {
    const { dialog } = await openDialog();
    const node = page.getByRole('dialog', { name: 'New matter' });
    await expect.element(node).toBeVisible();
    await expect
      .element(node)
      .toHaveAccessibleDescription(
        'Matters group time, bills and documents for one piece of work.',
      );
    expect(dialog.shadowRoot!.querySelector('dialog')!.matches(':modal')).toBe(true);
    expect(document.documentElement.style.overflow).toBe('hidden');
  });

  it('moves focus to the first field', async () => {
    await openDialog();
    const input = page.getByRole('textbox', { name: 'Client' }).element();
    expect(deepActiveElement()).toBe(input);
  });

  it('respects [autofocus]', async () => {
    const { root } = await fixture(`
      <clio-dialog label="Close matter">
        <p>Closing stops new time entries on 00142-Henderson.</p>
        <clio-button slot="footer" variant="secondary" autofocus data-dialog-close>Keep open</clio-button>
        <clio-button slot="footer" variant="danger" data-dialog-close value="close">Close matter</clio-button>
      </clio-dialog>`);
    root.querySelector<ClioDialog>('clio-dialog')!.show();
    await settle();
    expect(activeText()).toBe('Keep open');
  });

  it('traps Tab and Shift+Tab inside the dialog', async () => {
    await openDialog();
    // Client -> Description -> Cancel -> Save -> (wrap) Close
    await userEvent.tab();
    await userEvent.tab();
    await userEvent.tab();
    expect(activeText()).toBe('Save matter');
    await userEvent.tab();
    expect(activeLabel()).toBe('Close');
    await userEvent.tab({ shift: true });
    expect(activeText()).toBe('Save matter');
  });

  it('Escape closes it, fires events and returns focus to the opener', async () => {
    const { dialog, opener } = await openDialog();
    const request = vi.fn();
    const closed = vi.fn();
    dialog.addEventListener(
      'clio-request-close',
      (e) => void request((e as CustomEvent<unknown>).detail),
    );
    dialog.addEventListener('clio-close', closed);
    await userEvent.keyboard('{Escape}');
    await settle();
    expect(request).toHaveBeenCalledWith({ source: 'escape' });
    expect(closed).toHaveBeenCalledTimes(1);
    expect(dialog.open).toBe(false);
    expect(document.activeElement).toBe(opener);
    expect(document.documentElement.style.overflow).toBe('');
  });

  it('a cancelled clio-request-close keeps it open (unsaved changes)', async () => {
    const { dialog } = await openDialog();
    dialog.addEventListener('clio-request-close', (e) => e.preventDefault());
    await userEvent.keyboard('{Escape}');
    await userEvent.click(page.getByRole('button', { name: 'Close', exact: true }));
    await settle();
    expect(dialog.open).toBe(true);
  });

  it('the X button closes it', async () => {
    const { dialog } = await openDialog();
    await userEvent.click(page.getByRole('button', { name: 'Close', exact: true }));
    await settle();
    expect(dialog.open).toBe(false);
  });

  it('[data-dialog-close] closes it with its value as returnValue', async () => {
    const { dialog } = await openDialog();
    const closed = vi.fn();
    dialog.addEventListener('clio-close', (e) => void closed((e as CustomEvent<unknown>).detail));
    await userEvent.click(page.getByRole('button', { name: 'Cancel' }));
    await settle();
    expect(dialog.open).toBe(false);
    expect(dialog.returnValue).toBe('cancel');
    expect(closed).toHaveBeenCalledWith({ returnValue: 'cancel' });
  });

  it('a form inside submits natively, with validation', async () => {
    const { root } = await openDialog();
    const form = root.querySelector('form')!;
    const onSubmit = vi.fn((e: Event) => e.preventDefault());
    form.addEventListener('submit', onSubmit);
    await userEvent.click(page.getByRole('button', { name: 'Save matter' }));
    expect(onSubmit).not.toHaveBeenCalled();
    await userEvent.type(
      page.getByRole('textbox', { name: 'Client' }),
      'Margaret Henderson (Estate of)',
    );
    await userEvent.click(page.getByRole('button', { name: 'Save matter' }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(new FormData(form).get('client')).toBe('Margaret Henderson (Estate of)');
  });

  it('backdrop clicks only close it with light-dismiss', async () => {
    const { dialog } = await openDialog();
    const native = dialog.shadowRoot!.querySelector('dialog')!;
    native.dispatchEvent(
      new MouseEvent('click', { bubbles: true, composed: true, clientX: 2, clientY: 2 }),
    );
    await settle();
    expect(dialog.open).toBe(true);
    dialog.lightDismiss = true;
    native.dispatchEvent(
      new MouseEvent('click', { bubbles: true, composed: true, clientX: 2, clientY: 2 }),
    );
    await settle();
    expect(dialog.open).toBe(false);
  });

  it('can start open from markup', async () => {
    await fixture(
      '<clio-dialog label="Matter closed" open><p>00098-Tremblay is closed.</p></clio-dialog>',
    );
    await expect.element(page.getByRole('dialog', { name: 'Matter closed' })).toBeVisible();
  });
});
