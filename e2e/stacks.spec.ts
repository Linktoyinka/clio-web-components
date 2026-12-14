import { expect, test } from '@playwright/test';
import { open } from './helpers';

test.describe('Rails page', () => {
  test('the form validates natively, then shows the params Rails would get', async ({ page }) => {
    await open(page, '/rails.html');
    const form = page.locator('#matter-form');
    const params = page.locator('#params');
    await form.getByRole('button', { name: 'Create matter' }).click();
    await expect(params).toHaveText('Submit the form to see params.');

    await form.getByRole('textbox', { name: 'Client' }).fill('Josée Tremblay');
    await form
      .getByRole('textbox', { name: 'Description' })
      .fill('Parenting arrangement variation');
    await form.getByRole('combobox', { name: 'Practice area' }).selectOption('Family law');
    await form.getByRole('button', { name: 'Create matter' }).click();

    await expect(params).toContainText('"authenticity_token" => "[FILTERED]"');
    await expect(params).toContainText('"client_name" => "Josée Tremblay"');
    await expect(params).toContainText('"practice_area_id" => "4"');
    await expect(params).toContainText('"responsible_attorney_id" => "17"');
    await expect(params).toContainText('"open_date" => "2026-12-14"');
    await expect(params).toContainText('"commit" => "create"');
  });

  test('a model error blocks resubmission until the field is edited', async ({ page }) => {
    await open(page, '/rails.html');
    await page.getByRole('button', { name: 'Re-render with a model error' }).click();
    const client = page.locator('#matter-form').getByRole('textbox', { name: 'Client' });
    await expect(client).toHaveAccessibleDescription('Client must match an existing contact');
    await expect(client).toHaveAttribute('aria-invalid', 'true');
    await client.fill('Josée Tremblay');
    await expect(client).not.toHaveAttribute('aria-invalid', 'true');
  });
});

test.describe('React page', () => {
  test('React state drives the elements and their events', async ({ page }) => {
    await open(page, '/react.html');
    const table = page.getByRole('table', { name: 'Open and pending matters' });
    await expect(table.locator('tbody tr')).toHaveCount(10);

    await page.getByRole('searchbox', { name: 'Filter by matter or client' }).fill('okafor');
    await expect(table.locator('tbody tr')).toHaveCount(1);
    await page.getByRole('searchbox', { name: 'Filter by matter or client' }).fill('');

    await page.getByRole('checkbox', { name: 'Select 00142-Henderson' }).check();
    await page.getByRole('checkbox', { name: 'Select 00121-Nakamura' }).check();
    await page.getByRole('button', { name: 'Close 2 matters' }).click();
    const confirm = page.getByRole('dialog', { name: 'Close 2 matters?' });
    await page.locator('clio-dialog').getByRole('button', { name: 'Close matters' }).click();
    await expect(confirm).toBeHidden();
    await expect(table.locator('tbody tr')).toHaveCount(8);
    await expect(page.getByRole('status').filter({ hasText: '2 matters closed' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Close matters' })).toBeDisabled();
  });
});

test.describe('Component pages', () => {
  test('dialog page: unsaved text is protected by a first Escape', async ({ page }) => {
    await open(page, '/components/dialog.html');
    await page.getByRole('button', { name: 'Add note' }).click();
    const dialog = page.getByRole('dialog', { name: 'Add note to 00142-Henderson' });
    await page.getByRole('textbox', { name: 'Subject' }).fill('Call with executor');
    await page.keyboard.press('Escape');
    await expect(dialog).toBeVisible();
    await expect(page.getByText('This note is not saved')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(page.getByRole('button', { name: 'Add note' })).toBeFocused();
  });

  test('button page: submit sends the clicked button as submitter', async ({ page }) => {
    await open(page, '/components/button.html');
    await page.getByRole('button', { name: 'Save and add another' }).click();
    await expect(page.locator('#button-form-result')).toHaveText(
      'Submitted: contact[name]=Josée Tremblay, commit=save_and_new',
    );
  });

  test('toast page: errors stay until dismissed', async ({ page }) => {
    await open(page, '/components/toast.html');
    await page.getByRole('button', { name: 'Fail a sync' }).click();
    const toast = page.getByText('Could not sync 3 bills');
    await expect(toast).toBeVisible();
    await page.getByRole('button', { name: 'Dismiss' }).click();
    await expect(toast).toBeHidden();
  });
});
