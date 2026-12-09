// CT-5: the player browser, its filters, and the lists the star and the rank button fill.
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Board } from '../src/App';
import { FIXTURE_COPIED_AT } from '../src/data/copy';
import { EMPTY_LISTS, toggleRanked, toggleWatch, whereIs } from '../src/lists';
import { filterPlayers, fold, nextGame, NO_FILTERS } from '../src/players';
import { englishWords } from './english';
import { fixtureCopy } from './fixture-copy';

const copy = fixtureCopy();
const now = FIXTURE_COPIED_AT.getTime();
const britez = copy.players.find((p) => p.id === 101995)!; // Brítez, VIT, Zagueiro, C$ 5,02, Provável

beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe('lists', () => {
  it('star then unstar', () => {
    const on = toggleWatch(EMPTY_LISTS, britez);
    expect(whereIs(on, britez)).toBe('watch');
    expect(on.watch[3]).toEqual([101995]);
    expect(whereIs(toggleWatch(on, britez), britez)).toBeNull();
  });
  it('ranking a notable player moves him, so he is never on two lists', () => {
    const l = toggleRanked(toggleWatch(EMPTY_LISTS, britez), britez);
    expect(l.ranked[3]).toEqual([101995]);
    expect(l.watch[3]).toEqual([]);
    expect(toggleWatch(l, britez)).toBe(l); // the star does nothing to a ranked player
    expect(whereIs(toggleRanked(l, britez), britez)).toBeNull();
  });
});

describe('filterPlayers', () => {
  it('filters by position, club, price, status and name together', () => {
    const f = { ...NO_FILTERS, position: 3, clubs: [287], minPrice: 4, maxPrice: 6, status: 7, name: 'brite' };
    expect(filterPlayers(copy.players, f).map((p) => p.id)).toEqual([101995]);
    const all = filterPlayers(copy.players, f);
    for (const p of all) expect(p.club === 287 && p.position === 3 && p.status === 7 && p.price >= 4 && p.price <= 6).toBe(true);
  });
  it('ignores accents and case in names', () => {
    expect(fold('Brítez')).toBe('britez');
    expect(filterPlayers(copy.players, { ...NO_FILTERS, name: 'BRITEZ' }).map((p) => p.id)).toContain(101995);
  });
  it('sorts by price, average or last score, both ways', () => {
    for (const sort of ['price', 'average', 'lastScore'] as const) {
      const down = filterPlayers(copy.players, { ...NO_FILTERS, sort, desc: true }).map((p) => p[sort]);
      expect(down).toEqual([...down].sort((a, b) => b - a));
      const up = filterPlayers(copy.players, { ...NO_FILTERS, sort, desc: false }).map((p) => p[sort]);
      expect(up).toEqual([...up].sort((a, b) => a - b));
    }
  });
  it('two clubs = one game: only their players', () => {
    const shown = filterPlayers(copy.players, { ...NO_FILTERS, clubs: [262, 315] });
    expect(shown.length).toBeGreaterThan(0);
    expect(new Set(shown.map((p) => p.club))).toEqual(new Set([262, 315]));
  });
});

describe('nextGame', () => {
  it('names the opponent, home or away, and the opponent\'s place', () => {
    const g = copy.games.find((x) => x.home === 262)!;
    expect(nextGame(copy, 262)).toEqual({ opponent: g.away, home: true, opponentPos: g.awayPos, valid: g.valid });
    expect(nextGame(copy, g.away)).toEqual({ opponent: 262, home: false, opponentPos: g.homePos, valid: g.valid });
    expect(nextGame(copy, -1)).toBeNull();
  });
});

describe('the browser on the board', () => {
  const open = () => {
    render(<Board copy={copy} now={now} />);
    fireEvent.click(screen.getByRole('button', { name: 'Ver todos os jogadores' }));
    return screen.getByRole('region', { name: 'Todos os jogadores' });
  };
  const row = (id: number) => document.querySelector<HTMLElement>(`[data-player="${id}"]`)!;

  it('lists every player with his numbers and game', () => {
    const b = open();
    expect(within(b).getAllByTestId('player-row')).toHaveLength(copy.players.length);
    const g = nextGame(copy, britez.club)!;
    const text = row(101995).textContent!;
    expect(text).toContain('Brítez');
    expect(text).toContain('C$ 5,02');
    expect(text).toContain('3,15');
    expect(text).toContain('Provável');
    expect(text).toContain(`${g.home ? 'Em casa' : 'Fora'}, contra ${copy.clubs[g.opponent]!.abbr}`);
  });

  it('stays open while ten players are starred in a row, and they land in the right position', () => {
    const b = open();
    fireEvent.change(within(b).getByLabelText('Posição'), { target: { value: '5' } });
    const stars = within(b).getAllByRole('button', { name: /^Marcar .* como notável$/ }).slice(0, 10);
    for (const s of stars) fireEvent.click(s);
    expect(screen.getByRole('region', { name: 'Todos os jogadores' })).toBeTruthy();
    expect(within(b).getAllByRole('button', { name: /^Tirar .* dos notáveis$/ })).toHaveLength(10);
    const atacante = screen.getByRole('region', { name: 'Atacante' });
    expect(within(atacante).getByTestId('watch-list').children).toHaveLength(10);
  });

  it('star then unstar from the list', () => {
    open();
    fireEvent.click(within(row(101995)).getByRole('button', { name: 'Marcar Brítez como notável' }));
    expect(row(101995).dataset.where).toBe('watch');
    expect(within(screen.getByRole('region', { name: 'Zagueiro' })).getByTestId('watch-card').dataset.player).toBe('101995');
    fireEvent.click(within(row(101995)).getByRole('button', { name: 'Tirar Brítez dos notáveis' }));
    expect(row(101995).dataset.where).toBe('');
    expect(within(screen.getByRole('region', { name: 'Zagueiro' })).queryByTestId('watch-card')).toBeNull();
  });

  it('a ranked player shows as ranked, cannot be starred, and is kept after a reload', () => {
    const { unmount } = render(<Board copy={copy} now={now} />);
    fireEvent.click(within(screen.getByRole('region', { name: 'Zagueiro' })).getByRole('button', { name: '+ Jogadores' }));
    expect(screen.getByLabelText<HTMLSelectElement>('Posição').value).toBe('3');
    fireEvent.click(within(row(101995)).getByRole('button', { name: 'Pôr Brítez na sua lista' }));
    unmount();
    open();
    expect(row(101995).dataset.where).toBe('ranked');
    expect(within(row(101995)).getByRole('button', { name: 'Tirar Brítez da sua lista' }).textContent).toBe('✓ Na lista');
    expect(within(row(101995)).getByRole('button', { name: 'Marcar Brítez como notável' })).toHaveProperty('disabled', true);
    expect(within(screen.getByRole('region', { name: 'Zagueiro' })).getAllByTestId('rank-card').map((c) => c.querySelector('.card__name')?.textContent)).toEqual(['Brítez']);
  });

  it('the filters work together on screen', () => {
    const b = open();
    fireEvent.change(within(b).getByLabelText('Posição'), { target: { value: '3' } });
    fireEvent.change(within(b).getByLabelText('Time'), { target: { value: '287' } });
    fireEvent.change(within(b).getByLabelText('Preço mínimo'), { target: { value: '4' } });
    fireEvent.change(within(b).getByLabelText('Preço máximo'), { target: { value: '6,0' } });
    fireEvent.change(within(b).getByLabelText('Situação'), { target: { value: '7' } });
    fireEvent.change(within(b).getByLabelText('Nome do jogador'), { target: { value: 'brit' } });
    expect(within(b).getAllByTestId('player-row').map((r) => r.dataset.player)).toEqual(['101995']);
    expect(within(b).getByTestId('player-count').textContent).toBe('1 jogador');
  });

  it('clicking a game on the strip shows only its two clubs', () => {
    render(<Board copy={copy} now={now} />);
    const fla = screen.getAllByTestId('game').find((g) => g.textContent?.startsWith('FLA'))!;
    fireEvent.click(fla);
    const b = screen.getByRole('region', { name: 'Todos os jogadores' });
    expect(within(b).getByTestId('game-filter').textContent).toContain('FLA ×');
    const clubs = new Set(within(b).getAllByTestId('player-row').map((r) => copy.players.find((p) => p.id === Number(r.dataset.player))!.club));
    expect(clubs).toEqual(new Set([262, 315]));
    fireEvent.click(within(b).getByRole('button', { name: 'Ver todos os times' }));
    expect(within(b).getAllByTestId('player-row')).toHaveLength(copy.players.length);
  });

  it('shows no English word with the browser open', () => {
    const b = open();
    fireEvent.click(within(row(101995)).getByRole('button', { name: 'Marcar Brítez como notável' }));
    const words = [b.textContent ?? '', ...[...document.querySelectorAll('[title],[aria-label],[placeholder]')].flatMap((el) => ['title', 'aria-label', 'placeholder'].map((a) => el.getAttribute(a) ?? ''))].join(' ');
    expect(englishWords(words)).toEqual([]);
  });
});
