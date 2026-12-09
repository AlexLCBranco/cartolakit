// CT-4: the round's games strip on the real build, from the fixture copy.
import { expect, test } from '@playwright/test';

// Round 38 of 2026: the market closed 2026-12-02 at 21:29 (Brasília), every game at 21:30.
const close = Date.parse('2026-12-03T00:29:00Z');

test('ten games, all marked, the countdown ticking, and pointing lights a game\'s two clubs', async ({ page }) => {
  await page.route(/^(?!http:\/\/localhost:4191\/)/, (route) => route.abort());
  await page.clock.install({ time: close - (2 * 60 * 60 * 1000 + 5 * 60 * 1000 + 30_000) });
  await page.goto('/');
  await expect(page.getByTestId('game')).toHaveCount(10);
  await expect(page.getByText('Escalação antes do fechamento')).toHaveCount(10);
  await expect(page.getByTestId('countdown')).toHaveText('O mercado fecha em 2 horas e 5 minutos.');
  await page.clock.runFor(60 * 60 * 1000);
  await expect(page.getByTestId('countdown')).toHaveText('O mercado fecha em 1 hora e 5 minutos.');

  const fla = page.getByTestId('game').filter({ hasText: /^FLA/ });
  await fla.hover();
  await expect(page.locator('.board')).toHaveAttribute('data-lit-clubs', '262 315');
  await page.getByRole('region', { name: 'Seu time' }).hover();
  await expect(page.locator('.board')).toHaveAttribute('data-lit-clubs', '');

  await page.clock.runFor(2 * 60 * 60 * 1000);
  await expect(page.getByTestId('countdown')).toHaveText('O mercado já fechou.');
});
