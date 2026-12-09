// CT-3: the site's skeleton, from the fixture copy with every outside request refused.
import { expect, test, type Page } from '@playwright/test';
import { FIXTURE_COPIED_AT, STALE_AFTER_MS } from '../src/data/copy';
import { englishWords } from '../tests/english';

const outside: string[] = [];

async function open(page: Page, now: number) {
  await page.route(/^(?!http:\/\/localhost:4191\/)/, (route) => {
    outside.push(route.request().url());
    return route.abort();
  });
  await page.clock.setFixedTime(now);
  await page.goto('/');
}

test.beforeEach(() => {
  outside.length = 0;
});

test('loads from our copy with no outside request, in Portuguese', async ({ page }) => {
  await open(page, FIXTURE_COPIED_AT.getTime() + 60 * 60 * 1000);
  await expect(page).toHaveTitle('Rodada 38 · Planeje seu time');
  await expect(page.getByRole('heading', { name: 'Jogos da Rodada 38' })).toBeVisible();
  for (const p of ['Goleiro', 'Lateral', 'Zagueiro', 'Meia', 'Atacante', 'Técnico']) await expect(page.getByRole('region', { name: p })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Seu time' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Suas anotações' })).toBeVisible();
  await expect(page.getByText('Site não oficial. Não é da Globo nem do Cartola.')).toBeVisible();
  await expect(page.getByTestId('stale-notice')).toHaveCount(0);
  await expect(page.getByTestId('site-version')).toHaveText(/^v\d+\.\d+\.\d+$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
  expect(outside).toEqual([]);
});

test('everything is in view at once on a full desktop window, with no page scroll', async ({ page }) => {
  await open(page, FIXTURE_COPIED_AT.getTime());
  await page.getByRole('button', { name: 'Tabela' }).click();
  await page.getByRole('button', { name: 'Fixar' }).click();
  for (const name of ['Jogos da rodada', 'Goleiro', 'Técnico', 'Seu time', 'Suas anotações']) await expect(page.getByRole('region', { name })).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole('complementary', { name: 'Tabela do campeonato' })).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => document.documentElement.scrollHeight <= window.innerHeight)).toBe(true);
});

test('says the copy is old when it is, and still shows it', async ({ page }) => {
  await open(page, FIXTURE_COPIED_AT.getTime() + STALE_AFTER_MS + 60_000);
  await expect(page.getByTestId('stale-notice')).toHaveText('Estes dados são de 9 de dezembro às 09:00. Faz tempo que o Cartola não responde. Você está vendo a última cópia que temos.');
  await expect(page.getByRole('region', { name: 'Goleiro' })).toBeVisible();
});

test('says so plainly when the copy cannot be loaded, and tries again', async ({ page }) => {
  let fail = true;
  await page.route('**/data/cartola.json', (route) => (fail ? route.fulfill({ status: 503, body: '' }) : route.fallback()));
  await open(page, FIXTURE_COPIED_AT.getTime());
  await expect(page.getByRole('alert')).toContainText('Não conseguimos carregar os dados agora.');
  fail = false;
  await page.getByRole('button', { name: 'Tentar de novo' }).click();
  await expect(page.getByRole('region', { name: 'Goleiro' })).toBeVisible();
});

test('no English word anywhere on the page, its tooltips or its link preview', async ({ page }) => {
  await open(page, FIXTURE_COPIED_AT.getTime() + STALE_AFTER_MS + 60_000);
  await page.getByRole('button', { name: 'Tabela' }).click();
  await expect(page.getByRole('complementary')).toBeVisible();
  const words = await page.evaluate(() =>
    [
      document.body.innerText,
      document.title,
      ...[...document.querySelectorAll('[title],[aria-label],[placeholder],[alt]')].flatMap((el) => ['title', 'aria-label', 'placeholder', 'alt'].map((a) => el.getAttribute(a) ?? '')),
      ...[...document.querySelectorAll('meta[name=description],meta[property^="og:"]')].map((m) => m.getAttribute('content') ?? ''),
    ].join(' '),
  );
  expect(englishWords(words)).toEqual([]);
});

test('/version.json gives the version, the commit and the build time', async ({ request }) => {
  const v = await (await request.get('/version.json')).json();
  expect(v).toMatchObject({ version: expect.stringMatching(/^\d+\.\d+\.\d+$/), commit: expect.any(String), builtAt: expect.any(String) });
});

test('CT-14: the table slides in with the T key, fits the pinned panel, and lights the clubs of a game pointed at', async ({ page }) => {
  await open(page, FIXTURE_COPIED_AT.getTime());
  await expect(page.getByRole('region', { name: 'Goleiro' })).toBeVisible();
  const panel = page.getByRole('complementary', { name: 'Tabela do campeonato' });
  // The key listener is attached just after the first paint: under a loaded full run the first press can come before it.
  await expect(async () => {
    if ((await panel.count()) === 0) await page.keyboard.press('t');
    await expect(panel.getByTestId('league-row')).toHaveCount(20, { timeout: 1000 });
  }).toPass();
  await panel.getByRole('button', { name: 'Fixar' }).click();
  const table = panel.getByTestId('league-table');
  expect(await table.evaluate((t) => t.scrollWidth <= (t.parentElement as HTMLElement).clientWidth)).toBe(true);
  await page.getByTestId('game').first().hover();
  await expect(panel.locator('.league__row--lit')).toHaveCount(2);
  await page.keyboard.press('t');
  await expect(panel).toHaveCount(0);
});
