// CT-28: the odds tab shows the round's ten games from the saved odds answer (fixtures/2026/odds/odds.json), with every
// outside request refused: the browser never asks the odds source.
import { expect, test } from '@playwright/test';
import { FIXTURE_COPIED_AT } from '../src/data/copy';

test('the odds tab shows the ten games, fits the pinned panel, and the coach card shows his club\'s odds', async ({ page }) => {
  const outside: string[] = [];
  await page.route(/^(?!http:\/\/localhost:4191\/)/, (route) => {
    outside.push(route.request().url());
    return route.abort();
  });
  await page.clock.setFixedTime(FIXTURE_COPIED_AT.getTime());
  await page.goto('/');
  await page.getByRole('button', { name: 'Tabela' }).click();
  const panel = page.getByRole('complementary', { name: 'Painel lateral' });
  await panel.getByRole('button', { name: 'Fixar' }).click();
  await panel.getByRole('tab', { name: 'Cotações' }).click();
  const rows = panel.getByTestId('odds-row');
  await expect(rows).toHaveCount(10);
  await expect(rows.filter({ hasText: 'FLA x CHA' })).toHaveText('FLA x CHA1,405,008,00');
  const table = panel.getByTestId('odds-table');
  expect(await table.evaluate((t) => t.scrollWidth <= (t.parentElement as HTMLElement).clientWidth)).toBe(true);
  await page.getByRole('region', { name: 'Técnico' }).getByRole('button', { name: /^Começar com \d+ sugeridos$/ }).click();
  await expect(page.getByTestId('coach-odds').first()).toHaveText(/^Cotação da vitória do [A-Z]{3}: \d,\d\d\.$/);
  expect(outside.filter((u) => u.includes('the-odds-api'))).toEqual([]);
});
