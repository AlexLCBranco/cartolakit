// CT-10: the team on the pitch, on the real build — real clicks, from the fixture copy.
import { expect, test } from '@playwright/test';
import { FIXTURE_COPIED_AT } from '../src/data/copy';

test.beforeEach(async ({ page }) => {
  await page.route(/^(?!http:\/\/localhost:4191\/)/, (route) => route.abort());
  await page.clock.setFixedTime(FIXTURE_COPIED_AT.getTime());
  await page.goto('/');
});

test('click to pick, captain, formation, budget, the big pitch; a drag is not a pick', async ({ page }) => {
  const ata = page.getByRole('region', { name: 'Atacante' });
  await ata.getByRole('button', { name: 'Começar com 10 sugeridos' }).click();
  const cards = ata.getByTestId('rank-card');
  const pitch = page.getByTestId('pitch').first();
  const name0 = await cards.nth(0).locator('.card__name').textContent();

  await cards.nth(0).locator('.card__stats').click();
  await cards.nth(1).getByTestId('team-button').click();
  await expect(pitch.getByTestId('slot')).toHaveCount(2);
  await expect(cards.nth(0)).toHaveAttribute('data-in-team', 'true');

  // A drag reorders and picks nobody.
  const a = (await cards.nth(3).boundingBox())!;
  const b = (await cards.nth(2).boundingBox())!;
  await page.mouse.move(a.x + a.width / 2, a.y + 12);
  await page.mouse.down();
  await page.mouse.move(a.x + a.width / 2, a.y + 30, { steps: 5 });
  await page.mouse.move(b.x + b.width / 2, b.y + 10, { steps: 15 });
  await page.mouse.up();
  await expect(pitch.getByTestId('slot')).toHaveCount(2);
  await expect(page.getByTestId('team-message')).toHaveCount(0);

  await pitch.getByTestId('captain').first().click();
  await expect(pitch.getByTestId('captain').first()).toHaveAttribute('aria-pressed', 'true');

  await page.getByRole('combobox', { name: 'Formação do time' }).selectOption({ label: '4-5-1' });
  await expect(pitch.getByTestId('slot')).toHaveCount(1);
  await expect(pitch.getByTestId('slot')).toContainText(name0!);
  await expect(ata.getByTestId('starters-line')).toHaveText('Acima: o titular no 4-5-1');

  // Five midfielders fit inside the pitch beside the rankings.
  const meia = page.getByRole('region', { name: 'Meia' });
  await meia.getByRole('button', { name: 'Começar com 10 sugeridos' }).click();
  for (let i = 0; i < 5; i++) await meia.getByTestId('team-button').nth(i).click();
  await expect(pitch.getByTestId('slot')).toHaveCount(6);
  const box = (await pitch.boundingBox())!;
  for (const s of await pitch.locator('.slot').all()) {
    const r = (await s.boundingBox())!;
    expect(r.x).toBeGreaterThanOrEqual(box.x);
    expect(r.x + r.width).toBeLessThanOrEqual(box.x + box.width);
  }
  await page.getByRole('region', { name: 'Seu time' }).screenshot({ path: 'test-results/team-side.png' });

  const budget = page.getByRole('textbox', { name: 'Quanto você tem para gastar, em cartoletas' });
  await budget.fill('2');
  await budget.press('Enter');
  await expect(page.getByTestId('money')).toHaveAttribute('data-over', 'true');

  // Kept after a reload.
  await page.reload();
  await expect(page.getByTestId('pitch').getByTestId('slot')).toHaveCount(6);
  await expect(page.getByTestId('money')).toHaveAttribute('data-over', 'true');

  await page.getByRole('button', { name: 'Ver campo grande' }).click();
  await expect(page.getByTestId('pitch-big')).toBeVisible();
  await page.screenshot({ path: 'test-results/team-big.png' });
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('pitch-big')).toHaveCount(0);
});
