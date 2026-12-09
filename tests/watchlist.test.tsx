// CT-7: the notable players — compact lines, the numbers on pointing, a star lands in the right position's list.
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Board } from '../src/App';
import { FIXTURE_COPIED_AT } from '../src/data/copy';
import { LISTS_KEY } from '../src/lists';
import { nextGame, num2 } from '../src/players';
import { suggested } from '../src/ranking-rules';
import { fixtureCopy } from './fixture-copy';

const copy = fixtureCopy();
const now = FIXTURE_COPIED_AT.getTime();
const atas = suggested(copy, 5, 30);

beforeEach(() => localStorage.clear());
afterEach(cleanup);

const seed = (watch: number[]) => localStorage.setItem(`ct:${LISTS_KEY}`, JSON.stringify({ ranked: {}, watch: { 5: watch } }));

describe('notable players', () => {
  it('a line shows name, club, price and opponent', () => {
    const p = atas[0]!;
    seed([p.id]);
    render(<Board copy={copy} now={now} />);
    const line = within(screen.getByRole('region', { name: 'Atacante' })).getByTestId('watch-card');
    const g = nextGame(copy, p.club)!;
    expect(line.textContent).toBe(`${p.name}${copy.clubs[p.club]!.abbr}${num2(p.price)}× ${copy.clubs[g.opponent]!.abbr}○✎RL×`); // RL: CT-12
  });

  it('pointing at a line opens his full numbers; leaving closes them', () => {
    const p = atas[1]!;
    seed([p.id]);
    render(<Board copy={copy} now={now} />);
    const line = within(screen.getByRole('region', { name: 'Atacante' })).getByTestId('watch-card');
    fireEvent.pointerEnter(line);
    const peek = screen.getByTestId('peek');
    for (const t of [p.name, num2(p.average), String(p.games), num2(p.lastScore), 'Provável']) expect(peek.textContent).toContain(t);
    fireEvent.pointerLeave(line);
    expect(screen.queryByTestId('peek')).toBeNull();
  });

  it('thirty fit in the list, and × takes one off', () => {
    seed(atas.map((p) => p.id));
    render(<Board copy={copy} now={now} />);
    const region = screen.getByRole('region', { name: 'Atacante' });
    expect(within(region).getAllByTestId('watch-card')).toHaveLength(30);
    fireEvent.click(within(region).getByRole('button', { name: `Tirar ${atas[0]!.name} dos notáveis` }));
    expect(within(region).getAllByTestId('watch-card')).toHaveLength(29);
  });

  it('a starred player lands in his own position\'s list, not another', () => {
    render(<Board copy={copy} now={now} />);
    fireEvent.click(screen.getByRole('button', { name: 'Ver todos os jogadores' }));
    const b = screen.getByRole('region', { name: 'Todos os jogadores' });
    fireEvent.change(within(b).getByLabelText('Nome do jogador'), { target: { value: 'brítez' } });
    fireEvent.click(within(b).getByRole('button', { name: 'Marcar Brítez como notável' }));
    expect(within(screen.getByRole('region', { name: 'Zagueiro' })).getAllByTestId('watch-card').map((c) => c.dataset.player)).toEqual(['101995']);
    for (const other of ['Goleiro', 'Lateral', 'Meia', 'Atacante', 'Técnico']) expect(within(screen.getByRole('region', { name: other })).queryAllByTestId('watch-card')).toHaveLength(0);
  });
});
