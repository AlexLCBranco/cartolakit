// CT-21 (and CT-19, CT-20): a finished round's file, from the saved 2026 data; the round keeps its games.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { FIXTURE_COPIED_AT, type Copy } from '../src/data/copy';
import { makeRoundFile, roundPath } from '../src/data/round-files';
import { EMPTY_LISTS } from '../src/lists';
import { openRounds } from '../src/rounds';
import { newTeam } from '../src/team';
import { fixtureCopy } from './fixture-copy';

const read = (f: string) => JSON.parse(readFileSync(`fixtures/2026/${f}`, 'utf8'));

describe('round files', () => {
  it('hold the round\'s ten games with their final scores and every player\'s score, as Cartola gives them', () => {
    const f = makeRoundFile(2026, 5, read('partidas/5.json').partidas, read('pontuados/5.json'));
    expect(roundPath(2026, 5)).toBe('/data/rodadas/2026-5.json');
    expect(f.games).toHaveLength(10);
    expect(f.games.every((g) => g.homeScore !== null && g.awayScore !== null)).toBe(true);
    const raw = read('pontuados/5.json').atletas as Record<string, { pontuacao: number; entrou_em_campo: boolean }>;
    expect(Object.keys(f.scores)).toHaveLength(Object.keys(raw).length);
    expect(f.scores['102928']).toEqual({ points: raw['102928']!.pontuacao, played: true });
  });

  it('the round being played keeps its games, with the scores as they come in', () => {
    const base = fixtureCopy();
    const now = FIXTURE_COPIED_AT.getTime();
    const open: Copy = { ...base, gameOver: false, marketClose: new Date(now - 1000).toISOString(), games: base.games.map((g) => ({ ...g, homeScore: null, awayScore: null })) };
    const start = { lists: EMPTY_LISTS, trust: {}, team: newTeam(base) };
    let r = openRounds(null, start, open, now);
    expect(r.boards['2026-38']!.games!.every((g) => g.homeScore === null)).toBe(true);
    r = openRounds(r, start, { ...open, games: base.games }, now + 1000);
    expect(r.boards['2026-38']!.games).toEqual(base.games);
    expect(r.boards['2026-38']!.games!.every((g) => g.homeScore !== null)).toBe(true);
  });
});
