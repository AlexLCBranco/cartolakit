// CT-3: our copy of Cartola's data, built from the saved 2026 files (never live data).
import { describe, expect, it } from 'vitest';
import { FIXTURE_COPIED_AT, STALE_AFTER_MS, isStale } from '../src/data/copy';
import { fixtureCopy } from './fixture-copy';

describe('makeCopy', () => {
  const copy = fixtureCopy();

  it('keeps the round, the season and the market close', () => {
    expect(copy).toMatchObject({ season: 2026, round: 38, roundName: 'Rodada 38', gameOver: true, copiedAt: '2026-12-09T12:00:00.000Z' });
    // Cartola: closes 2026-12-02 21:29 Brasília time = 2026-12-03 00:29 UTC
    expect(copy.marketClose).toBe('2026-12-03T00:29:00.000Z');
  });

  it('keeps the ten games with kickoff in Brasília time, sorted by kickoff', () => {
    expect(copy.games).toHaveLength(10);
    const fla = copy.games.find((g) => g.id === 346245)!;
    expect(fla).toMatchObject({ home: 262, away: 315, homePos: 1, awayPos: 20, stadium: 'Maracanã', valid: true, kickoff: '2026-12-02T21:30:00-03:00' });
    expect(Date.parse(fla.kickoff)).toBe(1796257800 * 1000); // Cartola's own timestamp for that kickoff
    const times = copy.games.map((g) => Date.parse(g.kickoff));
    expect(times).toEqual([...times].sort((a, b) => a - b));
  });

  it('marks the games that do not count for the round', () => {
    expect(fixtureCopy(5).games.filter((g) => !g.valid)).toHaveLength(2); // DATA.md: round 5 had 2
  });

  it('keeps every player with the numbers a card shows', () => {
    expect(copy.players).toHaveLength(783);
    expect(copy.players.find((p) => p.id === 101995)).toEqual({ id: 101995, name: 'Brítez', club: 287, position: 3, status: 7, price: 5.02, average: 3.15, games: 14, lastScore: 1.5 });
  });

  it('keeps only the clubs that play, with names from Cartola', () => {
    expect(copy.clubs['1']).toBeUndefined(); // "Outros"
    expect(copy.clubs['262']?.abbr).toBe('FLA');
    for (const g of copy.games) expect(copy.clubs[g.home] && copy.clubs[g.away]).toBeTruthy();
  });

  it('keeps Cartola\'s Portuguese names for positions and statuses', () => {
    expect(Object.values(copy.positions).map((p) => p.name)).toEqual(['Goleiro', 'Lateral', 'Zagueiro', 'Meia', 'Atacante', 'Técnico']);
    expect(copy.statuses['7']).toBe('Provável');
  });
});

describe('isStale', () => {
  const t = FIXTURE_COPIED_AT.getTime();
  it('is fresh up to the limit and old after it', () => {
    expect(isStale({ copiedAt: FIXTURE_COPIED_AT.toISOString() }, t + STALE_AFTER_MS)).toBe(false);
    expect(isStale({ copiedAt: FIXTURE_COPIED_AT.toISOString() }, t + STALE_AFTER_MS + 1)).toBe(true);
  });
});
