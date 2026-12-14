import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { fixture, settle } from '../../../tests/fixture';
import './index';
import type { ClioToast } from './toast';

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe('<clio-toast>', () => {
  it('is a polite live region that exists before any message', async () => {
    const { el } = await fixture<ClioToast>('<clio-toast></clio-toast>');
    const region = page.getByRole('status');
    await expect.element(region).toHaveAttribute('aria-live', 'polite');
    el.show('Matter 00142-Henderson saved', { variant: 'success' });
    await expect.element(region).toHaveTextContent('Matter 00142-Henderson saved');
  });

  it('auto-dismisses after its duration and reports why', async () => {
    const { el } = await fixture<ClioToast>('<clio-toast duration="150"></clio-toast>');
    const dismissed = vi.fn();
    el.addEventListener(
      'clio-toast-dismiss',
      (e) => void dismissed((e as CustomEvent<unknown>).detail),
    );
    const id = el.show('Time entry added to 00157-Okafor');
    expect(el.toasts).toHaveLength(1);
    await vi.waitFor(() => expect(el.toasts).toHaveLength(0), { timeout: 1000 });
    expect(dismissed).toHaveBeenCalledWith(expect.objectContaining({ id, reason: 'timeout' }));
  });

  it('pauses while hovered and resumes after', async () => {
    const { root } = await fixture(
      '<clio-toast duration="1000"></clio-toast><p style="margin-top:12rem">Matters</p>',
    );
    const el = root.querySelector<ClioToast>('clio-toast')!;
    // The test iframe is tiny; keep the stack in flow so the pointer can reach it.
    el.style.position = 'static';
    el.show('Bill BL-2291 sent to Okafor Dental');
    await settle(root);
    await userEvent.hover(page.elementLocator(el.shadowRoot!.querySelector('.toast')!));
    await wait(1300);
    expect(el.toasts).toHaveLength(1);
    await userEvent.hover(page.getByText('Matters'));
    await vi.waitFor(() => expect(el.toasts).toHaveLength(0), { timeout: 2000 });
  });

  it('pauses while focus is inside', async () => {
    const { el } = await fixture<ClioToast>(
      '<button type="button">Elsewhere</button><clio-toast duration="300"></clio-toast>',
    ).then(({ root }) => ({ el: root.querySelector<ClioToast>('clio-toast')! }));
    el.show('Document uploaded to 00163-Prairie Seed Co-op');
    await settle(el.parentElement!);
    page.getByRole('button', { name: 'Dismiss' }).element().focus();
    await wait(500);
    expect(el.toasts).toHaveLength(1);
    (document.querySelector('button') as HTMLButtonElement).focus();
    await vi.waitFor(() => expect(el.toasts).toHaveLength(0), { timeout: 1000 });
  });

  it('errors stay until dismissed, and say they are errors', async () => {
    const { el } = await fixture<ClioToast>('<clio-toast duration="100"></clio-toast>');
    const dismissed = vi.fn();
    el.addEventListener(
      'clio-toast-dismiss',
      (e) => void dismissed((e as CustomEvent<{ reason: string }>).detail.reason),
    );
    el.show('Could not sync with QuickBooks Online', { variant: 'error' });
    await wait(300);
    expect(el.toasts).toHaveLength(1);
    const spoken = page.getByRole('status').element().textContent?.replace(/\s+/g, ' ');
    expect(spoken).toContain('Error: Could not sync with QuickBooks Online');
    await userEvent.click(page.getByRole('button', { name: 'Dismiss' }));
    expect(el.toasts).toHaveLength(0);
    expect(dismissed).toHaveBeenCalledWith('dismiss');
  });

  it('runs an action and closes', async () => {
    const { el } = await fixture<ClioToast>('<clio-toast></clio-toast>');
    const onClick = vi.fn();
    const onAction = vi.fn();
    el.addEventListener('clio-toast-action', onAction);
    el.show('Matter closed', { action: { label: 'Undo', onClick } });
    await userEvent.click(page.getByRole('button', { name: 'Undo' }));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(onAction).toHaveBeenCalledTimes(1);
    expect(el.toasts).toHaveLength(0);
  });

  it('renders a link action', async () => {
    const { el } = await fixture<ClioToast>('<clio-toast></clio-toast>');
    el.show('Matter created', { action: { label: 'View matter', href: '/matters/142' } });
    await expect
      .element(page.getByRole('link', { name: 'View matter' }))
      .toHaveAttribute('href', '/matters/142');
  });

  it('turns server-rendered children into toasts (a Rails flash)', async () => {
    const { el } = await fixture<ClioToast>(
      '<clio-toast><p data-variant="success">Matter 00163-Prairie Seed Co-op created</p></clio-toast>',
    );
    await vi.waitFor(() =>
      expect(el.toasts).toEqual([expect.objectContaining({ variant: 'success' })]),
    );
    expect(el.children).toHaveLength(0);
    await expect
      .element(page.getByRole('status'))
      .toHaveTextContent('Matter 00163-Prairie Seed Co-op created');
  });

  it('stacks several messages in order', async () => {
    const { el } = await fixture<ClioToast>('<clio-toast></clio-toast>');
    el.show('First');
    el.show('Second');
    await settle();
    expect(el.toasts.map((t) => t.message)).toEqual(['First', 'Second']);
    expect(el.shadowRoot!.querySelectorAll('.toast')).toHaveLength(2);
  });
});
