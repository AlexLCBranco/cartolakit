// CT-17: every club's games in every competition (the saved ESPN answers in fixtures/2026/espn), the days of rest
// around this round's game, and the team window that shows them.
import { readFileSync } from 'node:fs';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Board } from '../src/App';
import { clubGames, clubGamesDue, CLUB_GAMES_EVERY_MS, ESPN_TEAM, espnIds, fixtureClubGames, makeClubGames, type RawEspnEvent } from '../src/data/club-games';
import { FIXTURE_COPIED_AT } from '../src/data/copy';
import { daysBetween, lastAndNext, restAround } from '../src/rest';
import { fixtureCopy } from './fixture-copy';

const read = (f: string) => JSON.parse(readFileSync(`fixtures/2026/${f}`, 'utf8'));
const base = fixtureCopy();
const copy = { ...base, clubGames: fixtureClubGames(base.clubs, read, FIXTURE_COPIED_AT) };
// Round 38: the market closed 2026-12-02 at 21:29 (Brasília); Flamengo × Chapecoense at 21:30.
const beforeClose = Date.parse('2026-12-03T00:29:00Z') - 60 * 60 * 1000;
const FLA = 262;

beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe('the copy of the club games', () => {
  it('has every Cartola club of the round, each matched to its ESPN team', () => {
    expect(Object.keys(copy.clubGames.byClub)).toHaveLength(20);
    expect(copy.clubGames.missing).toEqual([]);
    for (const c of Object.values(base.clubs)) expect(ESPN_TEAM[c.id]).toBeTruthy();
  });

  it('matches a club missing from the fixed list by the code ESPN gives it', () => {
    const ids = espnIds({ 999: { id: 999, abbr: 'NEW' } }, { sports: [{ leagues: [{ teams: [{ team: { id: '77', abbreviation: 'NEW' } }] }] }] });
    expect(ids.get(999)).toBe('77');
  });

  it('keeps games of every competition, names them in Portuguese, and knows Cartola opponents', () => {
    const fla = copy.clubGames.byClub[FLA]!;
    expect(fla.name).toBe('Flamengo');
    expect(new Set(fla.games.map((g) => g.comp))).toEqual(new Set(['Libertadores', 'Brasileirão', 'Campeonato Carioca', 'Supercopa do Brasil']));
    const cha = fla.games.find((g) => g.date === '2026-12-03T00:30:00.000Z')!;
    expect(cha).toMatchObject({ league: true, home: true, played: true, goalsFor: 0, goalsAgainst: 0, opponent: { club: 315, name: 'Chapecoense' } });
    const next = fla.games.find((g) => g.comp === 'Supercopa do Brasil')!;
    expect(next).toMatchObject({ played: false, goalsFor: null, opponent: { club: 275 } });
  });

  it('leaves out postponed games and repeats, and gives a result only when ESPN gives both numbers', () => {
    const ev = (id: string, date: string, status: string, score: number | undefined): RawEspnEvent => ({
      id, date, league: { slug: 'bra.1' },
      competitions: [{ status: { type: { name: status, completed: status === 'STATUS_FULL_TIME' } }, competitors: [
        { homeAway: 'home', team: { id: '1', displayName: 'A' }, score: score === undefined ? undefined : { value: score } },
        { homeAway: 'away', team: { id: '2', displayName: 'B' }, score: { value: 1 } },
      ] }],
    });
    const games = clubGames('1', [ev('a', '2026-05-01T20:00Z', 'STATUS_FULL_TIME', 2), ev('a', '2026-05-01T20:00Z', 'STATUS_FULL_TIME', 2), ev('b', '2026-05-04T20:00Z', 'STATUS_POSTPONED', undefined), ev('c', '2026-05-08T20:00Z', 'STATUS_FULL_TIME', undefined)], new Map());
    expect(games.map((g) => g.id)).toEqual(['a', 'c']);
    expect(games[0]).toMatchObject({ goalsFor: 2, goalsAgainst: 1 });
    expect(games[1]).toMatchObject({ played: true, goalsFor: null, goalsAgainst: null });
  });

  it('lists a club whose games could not be read as missing', () => {
    const cg = makeClubGames(new Map([[FLA, '819']]), new Map(), new Map([[FLA, null]]), FIXTURE_COPIED_AT);
    expect(cg.missing).toEqual([FLA]);
    expect(cg.byClub[FLA]).toBeUndefined();
  });

  it('asks ESPN again only every 6 hours, or sooner when a club was missing', () => {
    const at = Date.parse('2026-12-09T12:00:00Z');
    expect(clubGamesDue(null, at)).toBe(true);
    expect(clubGamesDue({ copiedAt: new Date(at - CLUB_GAMES_EVERY_MS + 60_000).toISOString(), missing: [] }, at)).toBe(false);
    expect(clubGamesDue({ copiedAt: new Date(at - CLUB_GAMES_EVERY_MS).toISOString(), missing: [] }, at)).toBe(true);
    expect(clubGamesDue({ copiedAt: new Date(at - 60_000).toISOString(), missing: [FLA] }, at)).toBe(true);
  });
});

describe('rest days', () => {
  it('count calendar days in Brasília: Sunday to Wednesday is 3', () => {
    expect(daysBetween('2026-11-29T19:00:00Z', '2026-12-02T21:30:00-03:00')).toBe(3);
    // 23:30 in Brasília is already the next day in UTC: still the same day here.
    expect(daysBetween('2026-11-18T23:30:00Z', '2026-11-19T02:00:00Z')).toBe(0);
  });

  it('come from the fixtures: Flamengo rested 3 days before round 38 and plays again 42 days later', () => {
    const rest = restAround(copy.clubGames.byClub[FLA]!.games, '2026-12-02T21:30:00-03:00');
    expect(rest.before).toMatchObject({ days: 3, game: { opponent: { club: 294 }, comp: 'Brasileirão' } });
    expect(rest.after).toMatchObject({ days: 42, game: { opponent: { name: 'Boavista' }, comp: 'Campeonato Carioca' } });
  });

  it('a midweek cup game shows between two league games', () => {
    const espn = read('espn/schedule/2029-2026.json').events as RawEspnEvent[];
    const pal = clubGames('2029', espn, new Map([['2029', 275]]));
    const { last } = lastAndNext(pal, Date.parse('2026-10-18T12:00:00Z'));
    // Newest first: league on Saturday the 17th, Libertadores on Wednesday the 14th, league on Sunday the 11th.
    expect(last.slice(0, 3).map((g) => g.comp)).toEqual(['Brasileirão', 'Libertadores', 'Brasileirão']);
    const rest = restAround(pal, last[0]!.date);
    expect(rest.before).toMatchObject({ days: 3, game: { comp: 'Libertadores' } });
  });
});

describe('the team window', () => {
  it('opens from a club on a game, shows the two numbers, the last five and the next three', () => {
    render(<Board copy={copy} now={beforeClose} />);
    const game = screen.getAllByTestId('game').find((g) => g.textContent?.startsWith('FLA'))!;
    expect(within(game).getByTestId('rest-line').textContent).toBe('FLA 3d → 42d · CHA 8d → –');
    fireEvent.click(within(game).getByRole('button', { name: 'FLA' }));
    // The club opens its window; the game's player filter stays shut.
    expect(screen.queryByRole('region', { name: 'Todos os jogadores' })).toBeNull();
    const win = screen.getByTestId('team-window');
    expect(within(win).getByRole('heading', { level: 2 }).textContent).toBe('Flamengo: últimos e próximos jogos');
    expect(within(win).getByTestId('rest-before').textContent).toContain('3 dias');
    expect(within(win).getByTestId('rest-before').textContent).toContain('contra CFC (Brasileirão)');
    expect(within(win).getByTestId('rest-after').textContent).toContain('42 dias');
    const last = within(within(win).getByTestId('last-games')).getAllByTestId('tw-game');
    expect(last).toHaveLength(5);
    expect(last[0]!.textContent).toContain('CFC, fora');
    expect(last[0]!.textContent).toContain('2 × 2');
    expect(last[0]!.textContent).toContain('E');
    const next = within(within(win).getByTestId('next-games')).getAllByTestId('tw-game');
    expect(next.map((g) => g.textContent?.includes('CHA, em casa'))).toEqual([true, false, false]);
    expect(next[1]!.getAttribute('data-comp')).toBe('Campeonato Carioca');
    expect(within(win).getByTestId('club-games-source').textContent).toBe('Jogos copiados do ESPN em 9 de dezembro às 09:00.');
    fireEvent.click(within(win).getByRole('button', { name: 'Fechar' }));
    expect(screen.queryByTestId('team-window')).toBeNull();
  });

  it('opens from a club in the league table', () => {
    render(<Board copy={copy} now={beforeClose} />);
    fireEvent.click(screen.getByRole('button', { name: 'Tabela' }));
    const row = screen.getAllByTestId('league-row').find((r) => r.getAttribute('data-club') === '275')!;
    fireEvent.click(within(row).getByRole('button', { name: 'PAL' }));
    expect(within(screen.getByTestId('team-window')).getByRole('heading', { level: 2 }).textContent).toBe('Palmeiras: últimos e próximos jogos');
  });

  it('says so plainly when the games are missing or old', () => {
    const { unmount } = render(<Board copy={{ ...base, clubGames: null }} now={beforeClose} />);
    const game = screen.getAllByTestId('game').find((g) => g.textContent?.startsWith('FLA'))!;
    expect(within(game).queryByTestId('rest-line')).toBeNull();
    fireEvent.click(within(game).getByRole('button', { name: 'FLA' }));
    expect(screen.getByTestId('team-window').textContent).toContain('Ainda não temos os jogos deste time.');
    unmount();
    render(<Board copy={copy} now={FIXTURE_COPIED_AT.getTime() + 20 * 60 * 60 * 1000} />);
    fireEvent.click(within(screen.getAllByTestId('game').find((g) => g.textContent?.startsWith('FLA'))!).getByRole('button', { name: 'FLA' }));
    expect(screen.getByTestId('club-games-source').textContent).toContain('Faz tempo que não conseguimos atualizar.');
  });
});
