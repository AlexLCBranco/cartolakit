// CT-18 to CT-21: past rounds, on the real build. A closed round is seeded in the browser as CT-18 saves it.
import { expect, test } from '@playwright/test';
import { FIXTURE_COPIED_AT } from '../src/data/copy';

const rounds = {
  current: '2027-1',
  boards: {
    '2026-5': {
      key: '2026-5', season: 2026, round: 5, closeAt: '2026-05-01T19:00:00.000Z', closed: true, changedAt: '2026-05-01T18:00:00.000Z',
      lists: { ranked: { 5: [102928, 94583] }, watch: { 5: [80287] } },
      trust: { 102928: 'alta' },
      team: { formation: 3, players: [102928, 94583, 80287], captain: 80287, budget: 100 },
      people: { 102928: { name: 'Canobbio', club: 266, position: 5 }, 94583: { name: 'Atacante B', club: 262, position: 5 }, 80287: { name: 'Atacante C', club: 275, position: 5 } },
      clubs: { 266: 'FLU', 262: 'FLA', 275: 'PAL' },
      positions: { 5: 'Atacante' },
    },
    '2027-1': { key: '2027-1', season: 2027, round: 1, closeAt: null, closed: false, changedAt: null, lists: { ranked: {}, watch: {} }, trust: {}, team: { formation: 4, players: [], captain: null, budget: 100 } },
  },
};

test.beforeEach(async ({ page }) => {
  await page.route(/^(?!http:\/\/localhost:4191\/)/, (route) => route.abort());
  await page.clock.setFixedTime(FIXTURE_COPIED_AT.getTime());
  await page.addInitScript((r) => {
    if (!localStorage.getItem('ct:rounds:v1')) localStorage.setItem('ct:rounds:v1', r);
  }, JSON.stringify(rounds));
});

test('a past round opens from the board, read-only, as it was at the close', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('past-rounds').click();
  await expect(page).toHaveURL(/#rodadas$/);
  const round = page.getByTestId('archived-round');
  await expect(round.getByRole('heading', { level: 2 })).toHaveText('Rodada 5 de 2026');
  await expect(round.getByTestId('frozen-row')).toHaveCount(3);
  await expect(round.getByTestId('frozen-row').first()).toContainText('Canobbio');
  await page.getByTestId('back-to-board').click();
  await expect(page.getByRole('region', { name: 'Seu time' })).toBeVisible();
});
