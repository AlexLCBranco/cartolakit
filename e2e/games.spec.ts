// CT-4: the round's games strip on the real build, from the fixture copy.
import { expect, test } from '@playwright/test';

// Round 38 of 2026: the market closed 2026-12-02 at 21:29 (Brasília), every game at 21:30.
const close = Date.parse('2026-12-03T00:29:00Z');

test('ten games, all marked, the countdown ticking, and pointing lights a game\'s two clubs', async ({ page }) => {
  await page.route(/^(?!http:\/\/localhost:4191\/)/, (route) => route.abort());
  await page.clock.install({ time: close - (2 * 60 * 60 * 1000 + 5 * 60 * 1000 + 30_000) });
  await page.goto('/');
  await expect(page.getByTestId('game')).toHaveCount(10);
  await expect(page.getByText('Escalação antes')).toHaveCount(10);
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

test('CT-15: a game opens the lineup check: X links in a new tab, a tick flags the rest of the club', async ({ page }) => {
  await page.route(/^(?!http:\/\/localhost:4191\/)/, (route) => route.abort());
  await page.clock.setFixedTime(close - 60 * 60 * 1000);
  await page.goto('/');
  // Two players of the game on the lists, from the player browser.
  await page.getByRole('button', { name: 'Ver todos os jogadores' }).click();
  const browser = page.getByRole('region', { name: 'Todos os jogadores' });
  await page.getByTestId('game').filter({ hasText: /^FLA/ }).click();
  const rows = browser.getByTestId('player-row').filter({ has: page.locator('td', { hasText: /^FLA$/ }) });
  for (const i of [0, 1]) await rows.nth(i).locator('button.rank').click();
  const first = await rows.nth(0).getAttribute('data-player');
  await browser.getByRole('button', { name: 'Fechar jogadores' }).click();

  const fla = page.getByTestId('game').filter({ hasText: /^FLA/ });
  await fla.getByTestId('lineups-button').click();
  const box = page.getByRole('dialog');
  await expect(box.getByTestId('x-link').first()).toHaveAttribute('target', '_blank');
  await expect(box.getByTestId('x-link').first()).toHaveAttribute('href', 'https://x.com/Flamengo');
  await expect(box.getByRole('checkbox')).toHaveCount(2);
  await box.getByRole('checkbox').first().check();
  await page.keyboard.press('Escape');
  await expect(box).toHaveCount(0);
  await expect(page.getByTestId('not-starting')).toHaveCount(1);
  await expect(page.locator(`[data-player="${first}"] [data-testid="not-starting"]`)).toHaveCount(0);
});

test('CT-17: a club on a game opens its window: rest days, last five and next three in every competition', async ({ page }) => {
  await page.route(/^(?!http:\/\/localhost:4191\/)/, (route) => route.abort());
  await page.clock.setFixedTime(close - 60 * 60 * 1000);
  await page.goto('/');
  const fla = page.getByTestId('game').filter({ hasText: /^FLA/ });
  await expect(fla.getByTestId('rest-line')).toHaveText('FLA 3d → 42d · CHA 8d → –');
  await fla.getByRole('button', { name: 'FLA', exact: true }).click();
  const win = page.getByTestId('team-window');
  await expect(win.getByTestId('rest-before')).toContainText('3 dias');
  await expect(win.getByTestId('rest-after')).toContainText('42 dias');
  await expect(win.getByTestId('last-games').getByTestId('tw-game')).toHaveCount(5);
  await expect(win.getByTestId('next-games').getByTestId('tw-game')).toHaveCount(3);
  await expect(win.locator('[data-comp="Campeonato Carioca"]')).toHaveCount(2);
  await expect(page.getByRole('region', { name: 'Todos os jogadores' })).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(win).toHaveCount(0);
});

// A wider font (Verdana on Windows, DejaVu Sans on Linux, as on CI) must not wrap a game's lines: a taller strip
// pushes a notable player out of view (CT-7 promises about 26).
test('with a wide font, each line of a game box stays on one line', async ({ page }) => {
  await page.route(/^(?!http:\/\/localhost:4191\/)/, (route) => route.abort());
  await page.clock.install({ time: close - 2 * 60 * 60 * 1000 });
  await page.goto('/');
  await expect(page.getByTestId('game')).toHaveCount(10);
  await page.addStyleTag({ content: 'body, button { font-family: Verdana, "DejaVu Sans", sans-serif !important; }' });
  const tall = await page.evaluate(() => [...document.querySelectorAll('.game .badge, .game__when, .game__rest, .game__lineups')]
    .filter((el) => el.getBoundingClientRect().height > 20)
    .map((el) => (el as HTMLElement).innerText));
  expect(tall).toEqual([]);
});
