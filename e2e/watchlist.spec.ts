// CT-7: notable players on the real build — how many fit, the numbers on pointing, drag both ways.
import { expect, test, type Locator, type Page } from '@playwright/test';
import { FIXTURE_COPIED_AT } from '../src/data/copy';

test.beforeEach(async ({ page }) => {
  await page.route(/^(?!http:\/\/localhost:4191\/)/, (route) => route.abort());
  await page.clock.setFixedTime(FIXTURE_COPIED_AT.getTime());
  await page.goto('/');
});

async function drag(page: Page, from: Locator, to: Locator) {
  const a = (await from.boundingBox())!;
  const b = (await to.boundingBox())!;
  await page.mouse.move(a.x + a.width / 3, a.y + a.height / 2);
  await page.mouse.down();
  await page.mouse.move(a.x + a.width / 3, a.y + a.height / 2 + 15, { steps: 5 });
  await page.mouse.move(b.x + b.width / 2, b.y + Math.min(20, b.height / 3), { steps: 15 });
  await page.mouse.move(b.x + b.width / 2, b.y + Math.min(20, b.height / 3) + 1, { steps: 2 });
  await page.mouse.up();
}

test('thirty notables, the numbers on pointing, drag up into the ranking and back down', async ({ page }) => {
  const ata = page.getByRole('region', { name: 'Atacante' });
  // Thirty starred atacantes, from the browser.
  await ata.getByRole('button', { name: '+ Jogadores' }).click();
  const browser = page.getByRole('region', { name: 'Todos os jogadores' });
  const stars = browser.getByRole('button', { name: /^Marcar .* como notável$/ });
  for (let i = 0; i < 30; i++) await stars.first().click();
  await browser.getByRole('button', { name: 'Fechar jogadores' }).click();
  const lines = ata.getByTestId('watch-card');
  await expect(lines).toHaveCount(30);
  const shown = await ata.getByTestId('watch-list').evaluate((ol) => {
    const box = ol.getBoundingClientRect();
    return [...ol.children].filter((li) => li.getBoundingClientRect().bottom <= box.bottom + 1).length;
  });
  expect(shown).toBeGreaterThanOrEqual(25);

  const first = await lines.first().locator('.watch-card__name').textContent();
  await lines.first().hover();
  await expect(page.getByTestId('peek')).toContainText(first!);
  await expect(page.getByTestId('peek')).toContainText('Média');
  await page.screenshot({ path: 'test-results/ct7-watchlist.png' });

  await drag(page, lines.first(), ata.getByTestId('ranked-list'));
  await expect(ata.getByTestId('rank-card').locator('.card__name')).toHaveText([first!]);
  await expect(lines).toHaveCount(29);
  await drag(page, ata.getByTestId('rank-card').first(), lines.nth(2));
  await expect(ata.getByTestId('rank-card')).toHaveCount(0);
  await expect(lines).toHaveCount(30);
  await expect(lines.nth(2).locator('.watch-card__name')).toHaveText(first!);
});

// CT-8: the trust mark, clicked and keyed, follows the player when he is dragged to the other list.
test('trust: a click and the C key move it on; it follows the player into the ranking and stays after a reload', async ({ page }) => {
  const zag = page.getByRole('region', { name: 'Zagueiro' });
  await zag.getByRole('button', { name: 'Começar com 10 sugeridos' }).click();
  const first = zag.getByTestId('rank-card').first();
  const name = await first.locator('.card__name').textContent();
  await first.getByTestId('trust').click();
  await expect(first.getByTestId('trust')).toHaveText('Alta');
  await first.focus();
  await page.keyboard.press('c');
  await expect(first.getByTestId('trust')).toHaveText('Média');
  await drag(page, first, zag.getByTestId('watch-list'));
  const line = zag.getByTestId('watch-card').filter({ hasText: name! });
  await expect(line.getByTestId('trust')).toHaveText('Média');
  await expect(line).toHaveClass(/trust--media/);
  await page.reload();
  await expect(zag.getByTestId('watch-card').filter({ hasText: name! }).getByTestId('trust')).toHaveText('Média');
  await page.screenshot({ path: 'test-results/ct8-trust.png' });
});
