import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { fixture, nextSubmit, settle, shadow } from '../../../tests/fixture';
import './index';
import type { ClioTextField } from './text-field';

const form = (inner: string) => `<form>${inner}<button>Save</button></form>`;

describe('<clio-text-field>', () => {
  it('labels the input, so it is found by its accessible name', async () => {
    await fixture('<clio-text-field label="Matter description"></clio-text-field>');
    await expect.element(page.getByRole('textbox', { name: 'Matter description' })).toBeVisible();
  });

  it('connects the hint with aria-describedby', async () => {
    await fixture(
      '<clio-text-field label="Client reference" hint="As it appears on the engagement letter"></clio-text-field>',
    );
    await expect
      .element(page.getByRole('textbox', { name: 'Client reference' }))
      .toHaveAccessibleDescription('As it appears on the engagement letter');
  });

  it('submits its value under name with a plain form', async () => {
    const { root } = await fixture(
      form('<clio-text-field label="Description" name="matter[description]"></clio-text-field>'),
    );
    await userEvent.type(
      page.getByRole('textbox', { name: 'Description' }),
      'Estate administration',
    );
    const submitted = nextSubmit(root.querySelector('form')!);
    await page.getByRole('button', { name: 'Save' }).click();
    expect((await submitted).data.get('matter[description]')).toBe('Estate administration');
  });

  it('required: blocks submit, shows an inline error and focuses the field', async () => {
    const { root } = await fixture(
      form('<clio-text-field label="Client" name="client" required></clio-text-field>'),
    );
    const el = root.querySelector<ClioTextField>('clio-text-field')!;
    const onSubmit = vi.fn();
    root.querySelector('form')!.addEventListener('submit', onSubmit);
    expect(el.checkValidity()).toBe(false);
    expect(el.validity.valueMissing).toBe(true);

    await page.getByRole('button', { name: 'Save' }).click();
    await settle();
    expect(onSubmit).not.toHaveBeenCalled();
    const input = page.getByRole('textbox', { name: 'Client' });
    await expect.element(input).toHaveAttribute('aria-invalid', 'true');
    await expect.element(input).toHaveAccessibleDescription(el.validationMessage);
    expect(el.matches(':invalid')).toBe(true);
    expect(el.shadowRoot!.activeElement).toBe(shadow(el, 'input'));
  });

  it('does not show an error while the user is still typing their first value', async () => {
    await fixture('<clio-text-field label="Email" type="email"></clio-text-field>');
    const input = page.getByRole('textbox', { name: 'Email' });
    await userEvent.type(input, 'priya@');
    await expect.element(input).not.toHaveAttribute('aria-invalid');
    await userEvent.tab();
    await expect.element(input).toHaveAttribute('aria-invalid', 'true');
  });

  it('error attribute (a server error) shows and invalidates until edited', async () => {
    const { el } = await fixture<ClioTextField>(
      '<clio-text-field label="Matter number" name="number" value="00142" error="Matter number 00142 is already in use"></clio-text-field>',
    );
    const input = page.getByRole('textbox', { name: 'Matter number' });
    await expect
      .element(input)
      .toHaveAccessibleDescription('Matter number 00142 is already in use');
    expect(el.validity.customError).toBe(true);
    await userEvent.type(input, '3');
    await settle();
    expect(el.error).toBe('');
    expect(el.checkValidity()).toBe(true);
    await expect.element(input).not.toHaveAttribute('aria-invalid');
  });

  it('re-dispatches change from the host and lets input bubble', async () => {
    const { el } = await fixture<ClioTextField>(
      '<clio-text-field label="Client"></clio-text-field>',
    );
    const onInput = vi.fn();
    const onChange = vi.fn();
    el.addEventListener('input', onInput);
    el.addEventListener('change', onChange);
    await userEvent.type(page.getByRole('textbox', { name: 'Client' }), 'Okafor');
    await userEvent.tab();
    expect(onInput).toHaveBeenCalledTimes(6);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(el.value).toBe('Okafor');
  });

  it('form reset restores the original value', async () => {
    const { root } = await fixture(
      form('<clio-text-field label="Client" name="client" value="Henderson"></clio-text-field>'),
    );
    const el = root.querySelector<ClioTextField>('clio-text-field')!;
    await userEvent.fill(page.getByRole('textbox', { name: 'Client' }), 'Okafor');
    root.querySelector('form')!.reset();
    await settle();
    expect(el.value).toBe('Henderson');
    expect(shadow<HTMLInputElement>(el, 'input').value).toBe('Henderson');
  });

  it('disabled fields are skipped by the form', async () => {
    const { root } = await fixture(
      form(
        '<clio-text-field label="Client" name="client" value="Henderson" disabled required></clio-text-field>',
      ),
    );
    const f = root.querySelector('form')!;
    expect(f.checkValidity()).toBe(true);
    expect(new FormData(f).has('client')).toBe(false);
  });

  it('passes native constraints through (pattern)', async () => {
    const { el } = await fixture<ClioTextField>(
      '<clio-text-field label="Matter number" pattern="\\d{5}" value="142"></clio-text-field>',
    );
    expect(el.validity.patternMismatch).toBe(true);
    el.value = '00142';
    await el.updateComplete;
    expect(el.checkValidity()).toBe(true);
  });

  it('focus() moves focus to the inner input', async () => {
    const { el } = await fixture<ClioTextField>(
      '<clio-text-field label="Client"></clio-text-field>',
    );
    el.focus();
    expect(el.shadowRoot!.activeElement).toBe(shadow(el, 'input'));
  });
});
