// CT-9: notes on the real build — opening one moves only the cards below it; typing is kept; show / hide all.
import { expect, test } from '@playwright/test';
import { FIXTURE_COPIED_AT } from '../src/data/copy';

test.beforeEach(async ({ page }) => {
  await page.route(/^(?!http:\/\/localhost:4191\/)/, (route) => route.abort());
  await page.clock.setFixedTime(FIXTURE_COPIED_AT.getTime());
  await page.goto('/');
});

test('open and close a note: only the cards below move; the note is kept after a reload', async ({ page }) => {
  for (const name of ['Zagueiro', 'Meia']) await page.getByRole('region', { name }).getByRole('button', { name: 'Começar com 10 sugeridos' }).click();
  const zag = page.getByRole('region', { name: 'Zagueiro' }).getByTestId('rank-card');
  const meia = page.getByRole('region', { name: 'Meia' }).getByTestId('rank-card');
  const y = async () => ({ above: (await zag.nth(0).boundingBox())!.y, below: (await zag.nth(2).boundingBox())!.y, other: (await meia.nth(2).boundingBox())!.y, pad: (await page.getByRole('region', { name: 'Suas anotações' }).boundingBox())!.y });
  const before = await y();

  await zag.nth(1).getByTestId('note-button').click();
  const field = zag.nth(1).getByTestId('note-text');
  await expect(field).toBeVisible();
  await page.waitForTimeout(300); // the slide is 180 ms
  const opened = await y();
  expect(opened.above).toBe(before.above);
  expect(opened.other).toBe(before.other);
  expect(opened.pad).toBe(before.pad);
  expect(opened.below).toBeGreaterThan(before.below + 20);
  // Nothing is covered: the field ends above the next card.
  expect((await field.boundingBox())!.y + (await field.boundingBox())!.height).toBeLessThanOrEqual(opened.below);

  await field.fill('Pega o pênalti. Cuidado com o cartão.');
  await page.getByRole('region', { name: 'Suas anotações' }).getByTestId('note-text').fill('Lembrar: orçamento apertado.');
  await page.screenshot({ path: 'test-results/ct9-notes.png' });
  await zag.nth(1).getByTestId('note-button').click();
  await page.waitForTimeout(300);
  expect((await y()).below).toBe(before.below);

  await page.reload();
  await expect(zag.nth(1).getByTestId('note-button')).toHaveAttribute('data-has', 'true');
  await page.getByRole('button', { name: 'Mostrar todas' }).click();
  await expect(zag.nth(1).getByTestId('note-text')).toHaveValue('Pega o pênalti. Cuidado com o cartão.');
  await expect(page.getByTestId('note-area').and(page.locator('.note-area--open'))).toHaveCount(20);
  await expect(page.getByRole('region', { name: 'Suas anotações' }).getByTestId('note-text')).toHaveValue('Lembrar: orçamento apertado.');
  await page.getByRole('button', { name: 'Esconder todas' }).click();
  await expect(page.locator('.note-area--open')).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollHeight <= window.innerHeight)).toBe(true);
});

test('typing in a note never drags the card', async ({ page }) => {
  await page.getByRole('region', { name: 'Meia' }).getByRole('button', { name: 'Começar com 10 sugeridos' }).click();
  const cards = page.getByRole('region', { name: 'Meia' }).getByTestId('rank-card');
  const names = await cards.locator('.card__name').allTextContents();
  await cards.nth(0).getByTestId('note-button').click();
  const field = cards.nth(0).getByTestId('note-text');
  await field.fill('linha um');
  await page.waitForTimeout(300); // the slide is 180 ms: aim at the field once it is fully drawn
  const box = (await field.boundingBox())!;
  await page.mouse.move(box.x + 5, box.y + 8);
  await page.mouse.down();
  await page.mouse.move(box.x + 5, box.y + 200, { steps: 10 }); // selecting text, downwards
  await page.mouse.up();
  await field.press(' ');
  await field.press('Enter');
  await expect(cards.locator('.card__name')).toHaveText(names);
});
