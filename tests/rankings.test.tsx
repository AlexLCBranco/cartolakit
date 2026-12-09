// CT-6: power rankings — moves, renumbering, the starters' line from the formation, the next out, the 10 suggested.
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Board } from '../src/App';
import { FIXTURE_COPIED_AT } from '../src/data/copy';
import { EMPTY_LISTS, LISTS_KEY, type Lists } from '../src/lists';
import { formationById, movePlayer, probableStatus, removePlayer, startersIn, startWithSuggested, suggested } from '../src/ranking-rules';
import { Rankings } from '../src/Rankings';
import { englishWords } from './english';
import { fixtureCopy, forgetRounds, storedBoard } from './fixture-copy';

const copy = fixtureCopy();
const now = FIXTURE_COPIED_AT.getTime();
const MEIA = 4;
const meias = suggested(copy, MEIA);
const ids = meias.map((p) => p.id);
const withMeias: Lists = { ranked: { [MEIA]: ids.slice(0, 6) }, watch: { [MEIA]: ids.slice(6, 8) } };

beforeEach(() => localStorage.clear());
afterEach(cleanup);

const names = (region: string) => within(screen.getByRole('region', { name: region })).queryAllByTestId('rank-card').map((c) => c.querySelector('.card__name')?.textContent);

describe('ranking rules', () => {
  it('Cartola\'s default formation is 4-4-2, read from the copy and the rules file', () => {
    expect(copy.defaultFormation).toBe(4);
    expect(formationById(4)?.name).toBe('4-4-2');
    expect(startersIn(formationById(4), 'mei')).toBe(4);
    expect(startersIn(formationById(1), 'lat')).toBe(0);
    expect(startersIn(null, 'mei')).toBeNull();
  });

  it('moving inside a ranking puts the card where it is dropped', () => {
    const l = movePlayer(withMeias, MEIA, ids[5]!, 'ranked', 0);
    expect(l.ranked[MEIA]).toEqual([ids[5], ...ids.slice(0, 5)]);
    expect(movePlayer(l, MEIA, ids[5]!, 'ranked', 5).ranked[MEIA]).toEqual(ids.slice(0, 6));
  });

  it('moving between the ranking and the notables leaves the old list, so nobody is on two lists', () => {
    const down = movePlayer(withMeias, MEIA, ids[0]!, 'watch', 1);
    expect(down.ranked[MEIA]).toEqual(ids.slice(1, 6));
    expect(down.watch[MEIA]).toEqual([ids[6], ids[0], ids[7]]);
    const up = movePlayer(down, MEIA, ids[7]!, 'ranked', 99);
    expect(up.ranked[MEIA]).toEqual([...ids.slice(1, 6), ids[7]]);
    expect(up.watch[MEIA]).toEqual([ids[6], ids[0]]);
    expect(removePlayer(up, MEIA, ids[6]!).watch[MEIA]).toEqual([ids[0]]);
  });

  it('the 10 suggested are the highest averages among probable starters of the position', () => {
    const probable = probableStatus(copy);
    expect(copy.statuses[String(probable)]).toBe('Provável');
    expect(meias).toHaveLength(10);
    const pool = copy.players.filter((p) => p.position === MEIA && p.status === probable).map((p) => p.average).sort((a, b) => b - a);
    expect(meias.map((p) => p.average)).toEqual(pool.slice(0, 10));
    expect(meias.every((p) => p.position === MEIA && p.status === probable)).toBe(true);
  });

  it('suggestions fill only an empty ranking, and leave the notables they take', () => {
    const l = startWithSuggested({ ranked: {}, watch: { [MEIA]: [ids[3]!, 1] } }, MEIA, meias);
    expect(l.ranked[MEIA]).toEqual(ids);
    expect(l.watch[MEIA]).toEqual([1]);
    expect(startWithSuggested(withMeias, MEIA, meias)).toBe(withMeias);
  });
});

describe('Rankings on screen', () => {
  const draw = (lists: Lists, formation = 4) =>
    render(<Rankings copy={copy} lists={lists} onChange={() => {}} formation={formationById(formation)} onOpenBrowser={() => {}} />);

  it('numbers the cards in order and draws the line under the 4 starting meias of a 4-4-2', () => {
    draw(withMeias);
    const list = within(screen.getByRole('region', { name: 'Meia' })).getByTestId('ranked-list');
    const items = [...list.children];
    expect(items.map((li) => li.getAttribute('data-testid'))).toEqual(['rank-card', 'rank-card', 'rank-card', 'rank-card', 'starters-line', 'rank-card', 'rank-card']);
    expect(within(list).getAllByTestId('rank-number').map((n) => n.textContent)).toEqual(['1', '2', '3', '4', '5', '6']);
    expect(screen.getByTestId('starters-line').textContent).toBe('Acima: os 4 titulares no 4-4-2');
    const next = screen.getByTestId('next-out').closest('[data-testid="rank-card"]');
    expect(next?.getAttribute('data-player')).toBe(String(ids[4]));
  });

  it('the line follows the formation: 3 meias in a 4-3-3, 5 in a 3-5-2', () => {
    draw(withMeias, 3);
    expect(screen.getByTestId('next-out').closest('[data-testid="rank-card"]')?.getAttribute('data-player')).toBe(String(ids[3]));
    cleanup();
    draw(withMeias, 2);
    expect(screen.getByTestId('next-out').closest('[data-testid="rank-card"]')?.getAttribute('data-player')).toBe(String(ids[5]));
  });

  it('with fewer cards than starters, the line says how many are missing and nobody is next out', () => {
    draw({ ranked: { [MEIA]: ids.slice(0, 2) }, watch: {} });
    expect(screen.getByTestId('starters-line').textContent).toBe('Acima: os 4 titulares no 4-4-2Faltam 2 titulares');
    expect(screen.queryByTestId('next-out')).toBeNull();
  });

  it('a renumbered list after a move shows the new order', () => {
    draw(movePlayer(withMeias, MEIA, ids[5]!, 'ranked', 0));
    expect(names('Meia')[0]).toBe(meias[5]!.name);
    expect(within(screen.getByRole('region', { name: 'Meia' })).getAllByTestId('rank-number')[0]?.textContent).toBe('1');
  });
});

describe('Board with rankings', () => {
  it('"Começar com 10 sugeridos" fills that list, keeps it after a reload, and the screen has no English', () => {
    render(<Board copy={copy} now={now} />);
    const meia = screen.getByRole('region', { name: 'Meia' });
    fireEvent.click(within(meia).getByRole('button', { name: 'Começar com 10 sugeridos' }));
    expect(names('Meia')).toEqual(meias.map((p) => p.name));
    expect(storedBoard().lists.ranked[MEIA]).toEqual(ids);
    expect(englishWords(document.body.textContent ?? '')).toEqual([]);
    cleanup();
    render(<Board copy={copy} now={now} />);
    expect(names('Meia')).toHaveLength(10);
    expect(names('Goleiro')).toEqual([]);
  });

  it('the × takes a card off the list', () => {
    forgetRounds();
    localStorage.setItem(`ct:${LISTS_KEY}`, JSON.stringify({ ...EMPTY_LISTS, ranked: { [MEIA]: ids.slice(0, 2) } }));
    render(<Board copy={copy} now={now} />);
    fireEvent.click(screen.getByRole('button', { name: `Tirar ${meias[0]!.name} da lista` }));
    expect(names('Meia')).toEqual([meias[1]!.name]);
  });
});
