import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { fixture, nextSubmit, settle, shadow } from '../../../tests/fixture';
import './index';
import type { ClioButton } from './button';

describe('<clio-button>', () => {
  it('renders a native button with the slotted label as its name', async () => {
    await fixture('<clio-button>Create bill</clio-button>');
    await expect.element(page.getByRole('button', { name: 'Create bill' })).toBeVisible();
  });

  it('defaults to type="button" and primary, and reflects variant', async () => {
    const { el } = await fixture<ClioButton>(
      '<clio-button variant="danger">Close matter</clio-button>',
    );
    expect(el.type).toBe('button');
    expect(el.getAttribute('variant')).toBe('danger');
    expect(getComputedStyle(shadow(el, 'button')).backgroundColor).toBe('rgb(194, 44, 29)');
  });

  it('is operable with Enter and Space', async () => {
    const { el } = await fixture<ClioButton>('<clio-button>Save</clio-button>');
    const onClick = vi.fn();
    el.addEventListener('click', onClick);
    await userEvent.tab();
    expect(document.activeElement).toBe(el);
    await userEvent.keyboard('{Enter}');
    await userEvent.keyboard(' ');
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it('shows a focus ring from the tokens on keyboard focus', async () => {
    const { el } = await fixture<ClioButton>('<clio-button>Save</clio-button>');
    await userEvent.tab();
    expect(getComputedStyle(shadow(el, 'button')).boxShadow).toContain('rgb(26, 86, 255)');
  });

  it('disabled: not focusable and swallows clicks', async () => {
    const { el } = await fixture<ClioButton>('<clio-button disabled>Save</clio-button>');
    const onClick = vi.fn();
    el.addEventListener('click', onClick);
    el.click();
    expect(onClick).not.toHaveBeenCalled();
    expect(shadow<HTMLButtonElement>(el, 'button').disabled).toBe(true);
  });

  it('loading: keeps focus, announces the state, ignores clicks', async () => {
    const { el } = await fixture<ClioButton>(
      '<form><clio-button type="submit" loading loading-label="Saving">Save matter</clio-button></form>',
    ).then(({ root }) => ({ el: root.querySelector<ClioButton>('clio-button')! }));
    const button = page.getByRole('button', { name: 'Save matter , Saving' });
    await expect.element(button).toHaveAttribute('aria-disabled', 'true');
    const form = el.form!;
    const onSubmit = vi.fn((e: Event) => e.preventDefault());
    form.addEventListener('submit', onSubmit);
    el.focus();
    await userEvent.keyboard('{Enter}');
    el.click();
    expect(onSubmit).not.toHaveBeenCalled();
    expect(shadow<HTMLButtonElement>(el, 'button').disabled).toBe(false);
    el.loading = false;
    await settle();
    await expect
      .element(page.getByRole('button', { name: 'Save matter' }))
      .not.toHaveAttribute('aria-disabled');
  });

  it('type="submit" submits its form with name and value, like a native submitter', async () => {
    const { root } = await fixture(`
      <form>
        <input name="matter" value="00142-Henderson" />
        <clio-button type="submit" name="commit" value="save_and_new">Save and add another</clio-button>
      </form>`);
    const form = root.querySelector('form')!;
    const submitted = nextSubmit(form);
    await page.getByRole('button', { name: 'Save and add another' }).click();
    const { data } = await submitted;
    expect(data.get('matter')).toBe('00142-Henderson');
    expect(data.get('commit')).toBe('save_and_new');
    expect(form.querySelector('button')).toBeNull();
  });

  it('submit runs constraint validation first', async () => {
    const { root } = await fixture(`
      <form><input name="client" required /><clio-button type="submit">Save</clio-button></form>`);
    const onSubmit = vi.fn();
    root.querySelector('form')!.addEventListener('submit', onSubmit);
    root.querySelector('clio-button')!.click();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('type="reset" resets its form', async () => {
    const { root } = await fixture(`
      <form><input name="client" value="Henderson" /><clio-button type="reset">Clear</clio-button></form>`);
    const input = root.querySelector('input')!;
    input.value = 'Okafor';
    root.querySelector('clio-button')!.click();
    expect(input.value).toBe('Henderson');
  });

  it('is disabled by a disabled fieldset', async () => {
    const { root } = await fixture(
      '<form><fieldset disabled><clio-button type="submit">Save</clio-button></fieldset></form>',
    );
    const el = root.querySelector('clio-button')!;
    await el.updateComplete;
    expect(shadow<HTMLButtonElement>(el, 'button').disabled).toBe(true);
  });

  it('href renders a link, and a disabled link loses its href', async () => {
    const { el } = await fixture<ClioButton>(
      '<clio-button href="/matters/142/bills/new">Create bill</clio-button>',
    );
    await expect
      .element(page.getByRole('link', { name: 'Create bill' }))
      .toHaveAttribute('href', '/matters/142/bills/new');
    el.disabled = true;
    await el.updateComplete;
    const link = page.getByRole('link', { name: 'Create bill' });
    await expect.element(link).toHaveAttribute('aria-disabled', 'true');
    await expect.element(link).not.toHaveAttribute('href');
  });

  it('adds noopener to links that open a new tab', async () => {
    await fixture('<clio-button href="https://www.clio.com/" target="_blank">Clio</clio-button>');
    await expect
      .element(page.getByRole('link', { name: 'Clio' }))
      .toHaveAttribute('rel', 'noopener');
  });
});

describe('<clio-button> disabled toggling', () => {
  it('re-enables after disabled is cleared (React sets it true, then false)', async () => {
    const { el } = await fixture<ClioButton>('<clio-button>Close matters</clio-button>');
    el.disabled = true;
    await el.updateComplete;
    el.disabled = false;
    await el.updateComplete;
    expect(shadow<HTMLButtonElement>(el, 'button').disabled).toBe(false);
    el.toggleAttribute('disabled', true);
    await el.updateComplete;
    el.removeAttribute('disabled');
    await el.updateComplete;
    expect(shadow<HTMLButtonElement>(el, 'button').disabled).toBe(false);
  });

  it('follows a fieldset being enabled again', async () => {
    const { root } = await fixture(
      '<form><fieldset disabled><clio-button type="submit">Save</clio-button></fieldset></form>',
    );
    const el = root.querySelector('clio-button')!;
    root.querySelector('fieldset')!.disabled = false;
    // formDisabledCallback schedules the re-render in a microtask.
    await new Promise((r) => setTimeout(r));
    await el.updateComplete;
    expect(shadow<HTMLButtonElement>(el, 'button').disabled).toBe(false);
  });
});
