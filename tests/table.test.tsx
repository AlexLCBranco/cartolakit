// CT-14: the league table, computed from the saved 2026 results, and the side panel that shows it.
import { readFileSync } from 'node:fs';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Board } from '../src/App';
import { FIXTURE_COPIED_AT, finishedFromCopy, roundsToAsk, seasonResults, type RawGame } from '../src/data/copy';
import { leagueTable } from '../src/table';
import { fixtureCopy } from './fixture-copy';

const copy = fixtureCopy();
const now = FIXTURE_COPIED_AT.getTime();
const round = (r: number) => JSON.parse(readFileSync(`fixtures/2026/partidas/${r}.json`, 'utf8')) as { rodada: number; partidas: RawGame[] };

beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe('leagueTable', () => {
  const rows = leagueTable(copy)!;

  it('has the 20 clubs, each with 38 games, and its numbers add up', () => {
    expect(rows).toHaveLength(20);
    for (const r of rows) {
      expect(r.played).toBe(38);
      expect(r.wins + r.draws + r.losses).toBe(r.played);
      expect(r.points).toBe(3 * r.wins + r.draws);
      expect(r.goalDiff).toBe(r.goalsFor - r.goalsAgainst);
    }
  });

  it('counts the points again straight from the 38 saved fixture files', () => {
    const points: Record<number, number> = {};
    for (let r = 1; r <= 38; r++) {
      for (const g of round(r).partidas) {
        const [h, a] = [g.placar_oficial_mandante!, g.placar_oficial_visitante!];
        points[g.clube_casa_id] = (points[g.clube_casa_id] ?? 0) + (h > a ? 3 : h === a ? 1 : 0);
        points[g.clube_visitante_id] = (points[g.clube_visitante_id] ?? 0) + (a > h ? 3 : h === a ? 1 : 0);
      }
    }
    for (const r of rows) expect(r.points).toBe(points[r.club]);
    expect(rows.reduce((s, r) => s + r.played, 0)).toBe(380 * 2);
  });

  it('puts the clubs in the same places Cartola gives them', () => {
    for (const g of copy.games) {
      expect(rows.find((r) => r.club === g.home)?.place).toBe(g.homePos);
      expect(rows.find((r) => r.club === g.away)?.place).toBe(g.awayPos);
    }
    expect(rows[0]).toMatchObject({ club: 262, place: 1 });
  });

  it('counts a game that does not count for Cartola (round 4, 2–0 at Fonte Nova)', () => {
    const r4 = round(4).partidas.filter((g) => !g.valida);
    expect(r4.length).toBe(3);
    const { results } = seasonResults([round(4)]);
    expect(results).toHaveLength(10);
  });

  it('says nothing when the copy has no results', () => {
    expect(leagueTable({ ...copy, results: null })).toBeNull();
  });
});

describe('the timer asks Cartola only for rounds it does not have whole', () => {
  it('asks every round the first time, then only the rounds not yet finished', () => {
    expect(roundsToAsk(5, 2027, null)).toEqual([1, 2, 3, 4, 5]);
    const last = { season: 2027, results: [], finishedRounds: [1, 2, 3, 4] };
    expect(roundsToAsk(5, 2027, last)).toEqual([5]);
    expect(roundsToAsk(5, 2028, last)).toEqual([1, 2, 3, 4, 5]); // a new season starts over
  });

  it('a round with a game not played yet is asked again', () => {
    const r = round(10);
    r.partidas[0] = { ...r.partidas[0]!, placar_oficial_mandante: null, placar_oficial_visitante: null };
    const { finishedRounds, results } = seasonResults([round(9), r]);
    expect(finishedRounds).toEqual([9]);
    expect(results).toHaveLength(19);
  });

  it('kept rounds give the same table as asked ones', () => {
    const kept = finishedFromCopy(copy, Array.from({ length: 38 }, (_, i) => i + 1));
    expect(seasonResults(kept).results).toEqual(copy.results);
  });
});

describe('the side panel', () => {
  it('shows the table with its key, and marks this round\'s game beside each club', () => {
    render(<Board copy={copy} now={now} />);
    fireEvent.click(screen.getByRole('button', { name: 'Tabela' }));
    const panel = screen.getByRole('complementary', { name: 'Painel lateral' });
    expect(within(panel).getByRole('tab', { name: 'Tabela' }).getAttribute('aria-selected')).toBe('true');
    expect(within(panel).getAllByRole('tab').map((t) => t.textContent)).toEqual(['Tabela', 'Cotações']); // CT-28 added the odds tab
    const rows = within(panel).getAllByTestId('league-row');
    expect(rows).toHaveLength(20);
    expect(rows[0]!.textContent).toMatch(/^1FLACHA, casa82/); // Flamengo 1st with 82 points, at home against Chapecoense (20th)
    expect(panel.textContent).toContain('SG = saldo de gols (gols feitos menos gols sofridos)');
  });

  it('opens and closes with the T key, but not while typing', () => {
    render(<Board copy={copy} now={now} />);
    fireEvent.keyDown(window, { key: 't' });
    expect(screen.getByRole('complementary', { name: 'Painel lateral' })).toBeTruthy();
    fireEvent.keyDown(window, { key: 'T' });
    expect(screen.queryByRole('complementary')).toBeNull();
    const input = document.createElement('input');
    document.body.append(input);
    fireEvent.keyDown(input, { key: 't' });
    expect(screen.queryByRole('complementary')).toBeNull();
    input.remove();
  });

  it('pins, and remembers the pin and the tab', () => {
    const { unmount } = render(<Board copy={copy} now={now} />);
    fireEvent.click(screen.getByRole('button', { name: 'Tabela' }));
    fireEvent.click(screen.getByRole('button', { name: 'Fixar' }));
    unmount();
    const { container } = render(<Board copy={copy} now={now} />);
    expect(container.querySelector('.board--pinned')).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Tabela' }).getAttribute('aria-selected')).toBe('true');
  });

  it('says so when there are no results yet', () => {
    render(<Board copy={{ ...copy, results: null }} now={now} />);
    fireEvent.click(screen.getByRole('button', { name: 'Tabela' }));
    expect(within(screen.getByRole('complementary')).getByRole('status').textContent).toContain('Ainda não temos os resultados da temporada.');
  });
});
