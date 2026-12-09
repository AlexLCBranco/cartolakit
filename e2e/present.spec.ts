// CT-24: presentation mode on the real build: bigger cards, no edit control in view, the site's name and address on
// the board and on the big pitch (a video's closing shot).
import { expect, test } from '@playwright/test';
import { FIXTURE_COPIED_AT } from '../src/data/copy';
import { SITE_NAME } from '../src/site';

test.beforeEach(async ({ page }) => {
  await page.route(/^(?!http:\/\/localhost:4191\/)/, (route) => route.abort());
  await page.clock.setFixedTime(FIXTURE_COPIED_AT.getTime());
  await page.goto('/');
});

test('presentation mode: bigger cards, no edit control, name and address readable', async ({ page }) => {
  const ata = page.getByRole('region', { name: 'Atacante' });
  await ata.getByRole('button', { name: 'Começar com 10 sugeridos' }).click();
  await ata.getByTestId('team-button').nth(0).click();
  // Bigger cards: the text on them grows. (The card's height is no measure: its edit buttons go away.)
  const card = ata.getByTestId('rank-card').first().locator('.card__name');
  const before = (await card.boundingBox())!;

  await page.getByRole('button', { name: 'Modo apresentação' }).click();
  await expect(page.locator('.board')).toHaveAttribute('data-present', 'true');

  const after = (await card.boundingBox())!;
  expect(after.height).toBeGreaterThan(before.height * 1.15);
  // Every control still on screen only changes the view: none edits the board.
  const views = ['Sair da apresentação', 'Tabela', 'Mostrar todas', 'Esconder todas', 'Antes', 'Ao vivo', 'Depois', 'Ver campo grande', 'Seguir a rodada'];
  const controls = page.locator('.board :is(button, input, select, textarea):visible:not(:disabled)');
  const left = (await controls.evaluateAll((els) => els.map((e) => e.getAttribute('aria-label') || e.textContent?.trim() || '')))
    .filter((name) => !views.includes(name) && !/^[A-Z]{3}$/.test(name));
  expect(left).toEqual([]);
  await expect(page.getByTestId('lineups-button')).toHaveCount(0);

  const brand = page.getByTestId('brand');
  await expect(brand).toContainText(SITE_NAME);
  await expect(brand).toContainText('localhost:4191');
  const size = await brand.locator('.brand__name').evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  expect(size).toBeGreaterThanOrEqual(24);
  await page.screenshot({ path: 'test-results/present.png' });

  await page.getByRole('button', { name: 'Ver campo grande' }).click();
  await expect(page.getByTestId('pitch-big').getByTestId('brand')).toContainText(SITE_NAME);
  await page.getByTestId('pitch-big').screenshot({ path: 'test-results/present-pitch.png' });
});
