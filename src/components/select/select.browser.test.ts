import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { fixture, nextSubmit, settle, shadow } from '../../../tests/fixture';
import './index';
import type { ClioSelect } from './select';

const areas = `
  <option value="estates">Wills and estates</option>
  <option value="family">Family law</option>
  <option value="real-estate">Real estate</option>`;

describe('<clio-select>', () => {
  it('reads light-DOM <option>s (what Rails options_for_select emits)', async () => {
    const { el } = await fixture<ClioSelect>(
      `<clio-select label="Practice area">${areas}</clio-select>`,
    );
    const select = page.getByRole('combobox', { name: 'Practice area' });
    await expect.element(select).toBeVisible();
    expect(el.options.map((o) => o.label)).toEqual([
      'Wills and estates',
      'Family law',
      'Real estate',
    ]);
    expect(el.value).toBe('estates');
  });

  it('honours <option selected> and the value attribute', async () => {
    const { el } = await fixture<ClioSelect>(
      `<clio-select label="Practice area"><option value="a">A</option><option value="b" selected>B</option></clio-select>`,
    );
    expect(el.value).toBe('b');
    const second = await fixture<ClioSelect>(
      `<clio-select label="Practice area" value="family">${areas}</clio-select>`,
    );
    expect(second.el.value).toBe('family');
    expect(shadow<HTMLSelectElement>(second.el, 'select').value).toBe('family');
  });

  it('submits the chosen value and fires change', async () => {
    const { root } = await fixture(
      `<form><clio-select label="Practice area" name="matter[practice_area]">${areas}</clio-select><button>Save</button></form>`,
    );
    const el = root.querySelector<ClioSelect>('clio-select')!;
    const onChange = vi.fn();
    el.addEventListener('change', onChange);
    await userEvent.selectOptions(
      page.getByRole('combobox', { name: 'Practice area' }),
      'Family law',
    );
    expect(onChange).toHaveBeenCalledTimes(1);
    const submitted = nextSubmit(root.querySelector('form')!);
    await page.getByRole('button', { name: 'Save' }).click();
    expect((await submitted).data.get('matter[practice_area]')).toBe('family');
  });

  it('required with a placeholder is invalid until chosen', async () => {
    const { root } = await fixture(
      `<form><clio-select label="Responsible attorney" name="attorney" placeholder="Choose an attorney" required>
        <option value="17">Priya Raghunathan</option><option value="22">Daniel Okafor</option>
      </clio-select><button>Save</button></form>`,
    );
    const el = root.querySelector<ClioSelect>('clio-select')!;
    expect(el.value).toBe('');
    expect(el.validity.valueMissing).toBe(true);
    await page.getByRole('button', { name: 'Save' }).click();
    await settle();
    const select = page.getByRole('combobox', { name: 'Responsible attorney' });
    await expect.element(select).toHaveAttribute('aria-invalid', 'true');
    await userEvent.selectOptions(select, 'Daniel Okafor');
    await settle();
    expect(el.checkValidity()).toBe(true);
    await expect.element(select).not.toHaveAttribute('aria-invalid');
  });

  it('supports <optgroup>', async () => {
    await fixture(`<clio-select label="Attorney">
      <optgroup label="Calgary"><option value="17">Priya Raghunathan</option></optgroup>
      <optgroup label="Regina"><option value="22">Daniel Okafor</option></optgroup>
    </clio-select>`);
    const select = page.getByRole('combobox', { name: 'Attorney' }).element() as HTMLSelectElement;
    expect([...select.querySelectorAll('optgroup')].map((g) => g.label)).toEqual([
      'Calgary',
      'Regina',
    ]);
  });

  it('picks up options added later (Turbo frames, React re-renders)', async () => {
    const { el } = await fixture<ClioSelect>(
      '<clio-select label="Status" placeholder="Any status"></clio-select>',
    );
    el.insertAdjacentHTML(
      'beforeend',
      '<option value="open">Open</option><option value="pending">Pending</option>',
    );
    await vi.waitFor(() => expect(el.options).toHaveLength(2));
    await settle();
    expect(shadow<HTMLSelectElement>(el, 'select').options).toHaveLength(3);
    expect(el.value).toBe('');
  });

  it('keeps a value set from outside', async () => {
    const { el } = await fixture<ClioSelect>(
      `<clio-select label="Practice area">${areas}</clio-select>`,
    );
    el.value = 'real-estate';
    await el.updateComplete;
    expect(shadow<HTMLSelectElement>(el, 'select').value).toBe('real-estate');
    el.insertAdjacentHTML('beforeend', '<option value="corporate">Corporate</option>');
    await vi.waitFor(() => expect(el.options).toHaveLength(4));
    expect(el.value).toBe('real-estate');
  });

  it('is keyboard operable', async () => {
    const { el } = await fixture<ClioSelect>(
      `<clio-select label="Practice area">${areas}</clio-select>`,
    );
    await userEvent.tab();
    expect(el.shadowRoot!.activeElement).toBe(shadow(el, 'select'));
    await userEvent.keyboard('{ArrowDown}');
    await settle();
    expect(el.value).toBe('family');
  });

  it('form reset goes back to the original choice', async () => {
    const { root } = await fixture(
      `<form><clio-select label="Practice area" name="area">${areas}</clio-select></form>`,
    );
    const el = root.querySelector<ClioSelect>('clio-select')!;
    await userEvent.selectOptions(
      page.getByRole('combobox', { name: 'Practice area' }),
      'Real estate',
    );
    root.querySelector('form')!.reset();
    await settle();
    expect(el.value).toBe('estates');
  });
});
