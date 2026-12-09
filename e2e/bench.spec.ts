// CT-11: the bench on the real build: it fits under the pitch, its list of players opens in view, a too dear
// player is greyed, and a starter change turns a reserve red.
import { expect, test } from '@playwright/test';
import { FIXTURE_COPIED_AT } from '../src/data/copy';

test.beforeEach(async ({ page }) => {
  await page.route(/^(?!http:\/\/localhost:4191\/)/, (route) => route.abort());
  await page.clock.setFixedTime(FIXTURE_COPIED_AT.getTime());
  await page.goto('/');
});

test('pick a reserve from the ranking; a cheaper starter turns him red', async ({ page }) => {
  const ata = page.getByRole('region', { name: 'Atacante' });
  await ata.getByRole('button', { name: 'Começar com 10 sugeridos' }).click();
  const bench = page.getByTestId('bench');
  await expect(bench.getByTestId('bench-empty')).toHaveCount(5);
  const viewport = page.viewportSize()!;
  for (const place of await bench.getByTestId('bench-empty').all()) {
    const r = (await place.boundingBox())!;
    expect(r.y + r.height).toBeLessThanOrEqual(viewport.height);
  }

  // The first of the ten starts; the ones dearer than him are greyed.
  const prices = await ata.getByTestId('rank-card').evaluateAll((cards) => cards.map((c) => c.getAttribute('data-player')));
  await ata.getByTestId('team-button').first().click();
  await bench.getByRole('button', { name: '+ Atacante' }).click();
  const chooser = page.getByTestId('bench-chooser');
  await expect(chooser).toBeInViewport();
  await expect(chooser.getByTestId('bench-option')).toHaveCount(prices.length - 1);
  await expect(chooser.locator('[data-testid="bench-option"]:disabled').first()).toBeVisible();
  await chooser.locator('[data-testid="bench-option"]:enabled').first().click();
  await expect(bench.getByTestId('bench-place')).toHaveCount(1);
  await expect(chooser).toHaveCount(0);

  // Make the reserve break the rule: put the other attackers on the pitch one at a time until one is cheaper than him.
  const reserve = Number(await bench.getByTestId('bench-place').getAttribute('data-player'));
  const card = (id: string | null) => ata.locator(`[data-testid="rank-card"][data-player="${id}"]`);
  await page.getByTestId('pitch').getByRole('button', { name: /^Tirar / }).click(); // the first starter leaves the pitch
  for (const id of prices) {
    if (Number(id) === reserve) continue;
    await card(id).getByTestId('team-button').click();
    if (await bench.getByTestId('bench-place').getAttribute('data-bad') === 'true') break;
    await page.getByTestId('pitch').getByRole('button', { name: /^Tirar / }).click();
  }
  await expect(bench.getByTestId('bench-place')).toHaveAttribute('data-bad', 'true');
  await expect(bench.getByTestId('bench-reason')).toContainText('No Cartola, o reserva não pode custar mais');
  await expect(bench.getByTestId('bench-reason')).toBeInViewport();
});
