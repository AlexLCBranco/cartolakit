// Our copy of Cartola's data, built from the saved 2026 files (never live data).
import { readFileSync } from 'node:fs';
import { FIXTURE_COPIED_AT, makeCopy } from '../src/data/copy';

const read = (f: string) => JSON.parse(readFileSync(`fixtures/2026/${f}`, 'utf8'));
export const fixtureCopy = (round = 38) =>
  makeCopy({ status: read('mercado_status.json'), market: read('atletas_mercado.json'), games: read(`partidas/${round}.json`), clubs: read('clubes.json') }, FIXTURE_COPIED_AT);
