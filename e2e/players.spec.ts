// CT-5: the player browser on the real build, from the fixture copy.
import { expect, test } from '@playwright/test';
import { FIXTURE_COPIED_AT } from '../src/data/copy';

test.beforeEach(async ({ page }) => {
  await page.route(/^(?!http:\/\/localhost:4191\/)/, (route) => route.abort());
  await page.clock.setFixedTime(FIXTURE_COPIED_AT.getTime());
  await page.goto('/');
});

test('open from a list, filter, star and rank; the lists keep them after a reload', async ({ page }) => {
  await page.getByRole('region', { name: 'Zagueiro' }).getByRole('button', { name: '+ Jogadores' }).click();
  const browser = page.getByRole('region', { name: 'Todos os jogadores' });
  await expect(browser.getByLabel('Posição')).toHaveValue('3');
  await browser.getByLabel('Nome do jogador').fill('brítez');
  const row = browser.locator('[data-player="101995"]');
  await expect(browser.getByTestId('player-row')).toHaveCount(1);
  await row.getByRole('button', { name: 'Marcar Brítez como notável' }).click();
  await expect(page.getByRole('region', { name: 'Zagueiro' }).getByTestId('watch-card').locator('.watch-card__name')).toHaveText(['Brítez']);
  await row.getByRole('button', { name: 'Pôr Brítez na sua lista' }).click();
  await expect(row.getByRole('button', { name: 'Tirar Brítez da sua lista' })).toHaveText('✓ Na lista');
  await expect(page.getByRole('region', { name: 'Zagueiro' }).getByTestId('rank-card').locator('.card__name')).toHaveText(['Brítez']);
  await expect(row.getByRole('button', { name: /Brítez como notável/ })).toBeDisabled();

  await page.reload();
  await expect(page.getByRole('region', { name: 'Zagueiro' }).getByTestId('rank-card').locator('.card__name')).toHaveText(['Brítez']);
});

test('clicking a game shows only its two clubs, until "Ver todos os times"; with every player listed, all of the screen is still in view', async ({ page }) => {
  await page.getByTestId('game').filter({ hasText: /^FLA/ }).click();
  const browser = page.getByRole('region', { name: 'Todos os jogadores' });
  await expect(browser.getByTestId('game-filter')).toContainText('Só o jogo FLA × CHA');
  const clubs = await browser.getByTestId('player-row').locator('td:nth-child(3)').allTextContents();
  expect(new Set(clubs)).toEqual(new Set(['FLA', 'CHA']));
  await browser.getByRole('button', { name: 'Ver todos os times' }).click();
  await expect(browser.getByTestId('player-count')).toHaveText('783 jogadores');
  for (const name of ['Jogos da rodada', 'Todos os jogadores', 'Goleiro', 'Técnico', 'Seu time', 'Suas anotações']) await expect(page.getByRole('region', { name })).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => document.documentElement.scrollHeight <= window.innerHeight)).toBe(true);
  await page.screenshot({ path: 'test-results/ct5-browser.png' });
});
