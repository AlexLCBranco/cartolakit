// CT-28: the odds tab. The round's games with their win / draw / win odds, matched from The Odds API's answer, asked at
// most twice a day so a month stays far under the free plan's 500 credits.
import { readFileSync } from 'node:fs';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Board } from '../src/App';
import { coachOddsText } from '../src/Coach';
import { FIXTURE_COPIED_AT, type Copy } from '../src/data/copy';
import { matchOdds, nameScore, ODDS_MIN_GAP_MS, ODDS_RESERVE, ODDS_STALE_MS, oddsDue, oddsUrl, type Odds, type RawOddsEvent } from '../src/data/odds';
import { englishWords } from './english';
import { fixtureCopy, fixtureCopyWithOdds } from './fixture-copy';

const events = JSON.parse(readFileSync('fixtures/2026/odds/odds.json', 'utf8')) as RawOddsEvent[];
const copy = fixtureCopyWithOdds();
const now = FIXTURE_COPIED_AT.getTime();
const gameOf = (home: string, away: string) => copy.games.find((g) => copy.clubs[g.home]!.abbr === home && copy.clubs[g.away]!.abbr === away)!;

beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe('matching the odds to the round\'s games', () => {
  const { byGame, unmatched } = matchOdds(events, copy.games, copy.clubs);

  it('gives each of the ten games its odds, and leaves out a game of another round', () => {
    expect(Object.keys(byGame)).toHaveLength(10);
    expect(unmatched).toEqual(['Flamengo x Santos (2027-01-28T00:30:00Z)']);
  });

  it('averages the bookmakers: Flamengo 1,35 and 1,45 → 1,40', () => {
    expect(byGame[gameOf('FLA', 'CHA').id]).toEqual({ home: 1.4, draw: 5, away: 8, books: 2 });
  });

  it('tells the two Atléticos apart, by the other club of the game', () => {
    expect(byGame[gameOf('CAP', 'SAO').id]).toMatchObject({ home: 2.3, away: 3.2 });
    expect(byGame[gameOf('BAH', 'CAM').id]).toMatchObject({ home: 2.15, away: 3.4 });
    expect(nameScore('Athletico Paranaense', copy.clubs[293]!)).toBe(1);
    expect(nameScore('Atletico Mineiro', copy.clubs[282]!)).toBe(1);
  });

  it('gives no odds when the names fit no game of that time, or two games equally', () => {
    const odd = { ...events[0]!, home_team: 'Nobody FC', away_team: 'Somebody' };
    expect(matchOdds([odd], copy.games, copy.clubs).byGame).toEqual({});
    const later = { ...events[0]!, commence_time: '2026-12-03T05:00:00Z' }; // 4 h 30 after the kickoff
    expect(matchOdds([later], copy.games, copy.clubs).byGame).toEqual({});
  });

  it('asks for one market and one region: 1 credit a call', () => {
    const u = new URL(oddsUrl);
    expect(u.searchParams.get('markets')).toBe('h2h');
    expect(u.searchParams.get('regions')!.split(',')).toHaveLength(1);
    expect(u.searchParams.get('oddsFormat')).toBe('decimal');
    expect(u.searchParams.has('apiKey')).toBe(false); // the key goes in a header, never in the address
  });
});

describe('the timer asks for odds at most twice a day', () => {
  it('a 31-day month of every timer run, push and manual run costs at most 62 credits', () => {
    let last: Odds | null = null;
    const perDay = new Map<number, number>();
    for (let day = 1; day <= 31; day++) {
      for (let h = 0; h < 24; h += 3) {
        const at = new Date(Date.UTC(2027, 2, day, h, 17));
        for (const event of ['schedule', 'push', 'workflow_dispatch']) {
          if (oddsDue(event, at, last)) {
            last = { copiedAt: at.toISOString(), byGame: {}, remaining: 400 };
            perDay.set(day, (perDay.get(day) ?? 0) + 1);
          }
        }
      }
    }
    const total = [...perDay.values()].reduce((a, b) => a + b, 0);
    expect(total).toBe(62);
    expect(Math.max(...perDay.values())).toBe(2);
  });

  it('even late runs never ask twice within 6 hours', () => {
    const last = { copiedAt: '2027-03-01T11:50:00Z', remaining: 400 };
    expect(oddsDue('schedule', new Date(Date.parse(last.copiedAt) + ODDS_MIN_GAP_MS - 1), last)).toBe(false);
    expect(oddsDue('schedule', new Date('2027-03-01T21:17:00Z'), last)).toBe(true);
  });

  it('never on a push or a manual run, and never below the reserve of credits', () => {
    const at = new Date('2027-03-01T09:17:00Z');
    expect(oddsDue('push', at, null)).toBe(false);
    expect(oddsDue('workflow_dispatch', at, null)).toBe(false);
    expect(oddsDue(undefined, at, null)).toBe(false);
    expect(oddsDue('schedule', at, null)).toBe(true);
    expect(oddsDue('schedule', at, { copiedAt: '2027-02-28T21:17:00Z', remaining: ODDS_RESERVE - 1 })).toBe(false);
  });
});

describe('the odds tab', () => {
  const openOdds = (c: Copy = copy, at = now) => {
    render(<Board copy={c} now={at} />);
    fireEvent.click(screen.getByRole('button', { name: 'Tabela' }));
    fireEvent.click(screen.getByRole('tab', { name: 'Cotações' }));
    return within(screen.getByRole('tabpanel', { name: 'Cotações' }));
  };

  it('shows the ten games with home, draw and away, in Portuguese, with a worked example', () => {
    const tab = openOdds();
    const rows = tab.getAllByTestId('odds-row');
    expect(rows).toHaveLength(10);
    const fla = rows.find((r) => r.dataset.game === String(gameOf('FLA', 'CHA').id))!;
    expect(fla.textContent).toBe('FLA x CHA1,405,008,00');
    expect(tab.getByTestId('odds-example').textContent).toContain('a vitória do FLA está 1,40 e a do CHA está 8,00. O número do FLA é menor: ele é o favorito.');
    expect(tab.queryByTestId('odds-stale')).toBeNull();
    const panel = screen.getByRole('complementary', { name: 'Painel lateral' });
    expect(englishWords(panel.textContent ?? '')).toEqual([]);
    expect(englishWords([...panel.querySelectorAll('[title]')].map((e) => e.getAttribute('title')).join(' '))).toEqual([]);
  });

  it('a game with no odds says so instead of a number', () => {
    const { [String(gameOf('FLA', 'CHA').id)]: _gone, ...rest } = copy.odds.byGame;
    const tab = openOdds({ ...copy, odds: { ...copy.odds, byGame: rest } });
    const fla = tab.getAllByTestId('odds-row').find((r) => r.dataset.game === String(gameOf('FLA', 'CHA').id))!;
    expect(fla.textContent).toBe('FLA x CHAsem cotação ainda');
  });

  it('says when the odds are old, and when there are none', () => {
    expect(openOdds(copy, now + ODDS_STALE_MS + 1).getByTestId('odds-stale').textContent).toContain('Elas podem ter mudado desde então.');
    cleanup();
    localStorage.clear();
    expect(openOdds(fixtureCopy()).getByTestId('odds-none').textContent).toContain('Ainda não temos as cotações desta rodada.');
  });

  it('the coach card shows his club\'s win odds from the same copy', () => {
    expect(coachOddsText(copy, 262)).toBe('Cotação da vitória do FLA: 1,40.');
    expect(coachOddsText(copy, 315)).toBe('Cotação da vitória do CHA: 8,00.');
    expect(coachOddsText(fixtureCopy(), 262)).toBeNull();
  });
});
