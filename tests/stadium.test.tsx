// CT-16: where each game is played, from Cartola's fixtures. The weather was left out: Open-Meteo's free plan is for
// non-commercial use only (its terms, read 2026-12-09), and this site will earn money one day (IDEAS.md, I-7).
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Board } from '../src/App';
import { FIXTURE_COPIED_AT } from '../src/data/copy';
import { stadiumText } from '../src/games';
import { fixtureCopy } from './fixture-copy';

const copy = fixtureCopy();
const now = FIXTURE_COPIED_AT.getTime();
const flaGame = () => screen.getAllByTestId('game').find((g) => g.textContent?.startsWith('FLA'))!;

beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe('the stadium of each game', () => {
  it('opening a game shows where it is played', () => {
    render(<Board copy={copy} now={now} />);
    fireEvent.click(flaGame());
    expect(within(screen.getByRole('region', { name: 'Todos os jogadores' })).getByTestId('game-where').textContent).toBe('No Maracanã');
  });

  it('the game\'s box says where and when', () => {
    render(<Board copy={copy} now={now} />);
    fireEvent.click(within(flaGame()).getByTestId('lineups-button'));
    expect(within(screen.getByRole('dialog')).getByTestId('game-where').textContent).toBe('No Maracanã · qua. 02/12 · 21:30');
  });

  it('every 2026 game of the saved round has its stadium, and a missing one is said plainly', () => {
    for (const g of copy.games) expect(g.stadium).not.toBe('');
    expect(stadiumText({ stadium: '' })).toBe('O Cartola ainda não disse o estádio.');
  });

  it('asks no weather from the browser', () => {
    const calls: string[] = [];
    const real = globalThis.fetch;
    globalThis.fetch = ((u: RequestInfo | URL) => { calls.push(String(u)); return Promise.reject(new Error('no')); }) as typeof fetch;
    try {
      render(<Board copy={copy} now={now} />);
      fireEvent.click(within(flaGame()).getByTestId('lineups-button'));
    } finally {
      globalThis.fetch = real;
    }
    expect(calls).toEqual([]);
  });
});
