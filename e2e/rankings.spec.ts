// CT-6: power rankings on the real build — real mouse drags, from the fixture copy.
import { expect, test, type Locator, type Page } from '@playwright/test';
import { FIXTURE_COPIED_AT } from '../src/data/copy';

test.beforeEach(async ({ page }) => {
  await page.route(/^(?!http:\/\/localhost:4191\/)/, (route) => route.abort());
  await page.clock.setFixedTime(FIXTURE_COPIED_AT.getTime());
  await page.goto('/');
});

/** A drag the way a hand does it: press, move in small steps, release. */
async function drag(page: Page, from: Locator, to: Locator, where: 'top' | 'bottom' = 'top') {
  const a = (await from.boundingBox())!;
  const b = (await to.boundingBox())!;
  await page.mouse.move(a.x + a.width / 2, a.y + 12);
  await page.mouse.down();
  await page.mouse.move(a.x + a.width / 2, a.y + 30, { steps: 5 });
  const y = where === 'top' ? b.y + Math.min(20, b.height / 3) : b.y + b.height - Math.min(20, b.height / 3);
  await page.mouse.move(b.x + b.width / 2, y, { steps: 15 });
  await page.mouse.move(b.x + b.width / 2, y + (where === 'top' ? 1 : -1), { steps: 2 });
  await page.mouse.up();
}

test('start with 10 suggested, drag to rerank, drag down to the notables and back; the line and next out follow', async ({ page }) => {
  const meia = page.getByRole('region', { name: 'Meia' });
  await meia.getByRole('button', { name: 'Começar com 10 sugeridos' }).click();
  const cards = meia.getByTestId('rank-card');
  await expect(cards).toHaveCount(10);
  const before = await cards.locator('.card__name').allTextContents();
  // 4-4-2 (Cartola's default): 4 starting meias, the 5th card is next out.
  await expect(meia.getByTestId('starters-line')).toHaveText('Acima: os 4 titulares no 4-4-2');
  await expect(cards.nth(4).getByTestId('next-out')).toHaveText('Próximo a entrar');

  await drag(page, cards.nth(2), cards.nth(0));
  const after = await cards.locator('.card__name').allTextContents();
  expect(after).toEqual([before[2], before[0], before[1], ...before.slice(3)]);
  await expect(meia.getByTestId('rank-number')).toHaveText(['1', '2', '3', '4', '5', '6', '7', '8', '9', '10']);

  // The first starter goes down to the notables: the next out moves up into the eleven.
  await drag(page, cards.nth(0), meia.getByTestId('watch-list'));
  await expect(cards).toHaveCount(9);
  await expect(meia.getByTestId('watch-card').locator('.watch-card__name')).toHaveText([before[2]!]);
  await expect(cards.nth(4).getByTestId('next-out')).toBeVisible();
  await expect(cards.nth(4).locator('.card__name')).toHaveText(before[5]!);

  // And back up, to the top.
  await drag(page, meia.getByTestId('watch-card').first(), cards.nth(0));
  await expect(cards).toHaveCount(10);
  await expect(cards.first().locator('.card__name')).toHaveText(before[2]!);

  await page.reload();
  await expect(meia.getByTestId('rank-card').locator('.card__name')).toHaveText(after);
  for (const name of ['Jogos da rodada', 'Goleiro', 'Técnico', 'Seu time', 'Suas anotações']) await expect(page.getByRole('region', { name })).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => document.documentElement.scrollHeight <= window.innerHeight)).toBe(true);
  await page.screenshot({ path: 'test-results/ct6-rankings.png' });
});
