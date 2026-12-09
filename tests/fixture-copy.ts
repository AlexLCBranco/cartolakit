// Our copy of Cartola's data, built from the saved 2026 files (never live data).
import { readFileSync } from 'node:fs';
import { FIXTURE_COPIED_AT, makeCopy, recentRounds } from '../src/data/copy';
import { matchOdds, type RawOddsEvent } from '../src/data/odds';

const read = (f: string) => JSON.parse(readFileSync(`fixtures/2026/${f}`, 'utf8'));
export const fixtureCopy = (round = 38) => {
  const status = read('mercado_status.json');
  const scores = recentRounds(status).map((r) => read(`pontuados/${r}.json`));
  const season = Array.from({ length: round }, (_, i) => read(`partidas/${i + 1}.json`));
  return makeCopy({ status, market: read('atletas_mercado.json'), games: read(`partidas/${round}.json`), clubs: read('clubes.json'), scores, season }, FIXTURE_COPIED_AT);
};

/** CT-18: the board of the round being planned, as saved in the browser. */
export const storedBoard = () => {
  const r = JSON.parse(localStorage.getItem('ct:rounds:v1')!);
  return r.boards[r.current];
};
/** Seeds the board through its pre-CT-18 keys: the next render moves them into the round's board. */
export const forgetRounds = () => localStorage.removeItem('ct:rounds:v1');

/** CT-28: the copy with the odds of fixtures/2026/odds/odds.json, as `npm run snapshot:fixtures` builds it. */
export const fixtureCopyWithOdds = (round = 38) => {
  const copy = fixtureCopy(round);
  const { byGame } = matchOdds(read('odds/odds.json') as RawOddsEvent[], copy.games, copy.clubs);
  return { ...copy, odds: { copiedAt: FIXTURE_COPIED_AT.toISOString(), byGame, remaining: null } };
};
