// CT-20: your rankings next to what happened, and your mistakes as lessons.
import { readFileSync } from 'node:fs';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Board } from '../src/App';
import { Archive } from '../src/Archive';
import { FIXTURE_COPIED_AT } from '../src/data/copy';
import { makeRoundFile } from '../src/data/round-files';
import { LessonsPage } from '../src/LessonsView';
import { lessons } from '../src/lessons';
import { notesKeyOf, ROUNDS_KEY, type RoundBoard, type Rounds } from '../src/rounds';
import { englishWords } from './english';
import { fixtureCopy } from './fixture-copy';

const read = (f: string) => JSON.parse(readFileSync(`fixtures/2026/${f}`, 'utf8'));
const final = makeRoundFile(2026, 5, read('partidas/5.json').partidas, read('pontuados/5.json'));
const copy = fixtureCopy();
const now = FIXTURE_COPIED_AT.getTime();
// Round 5 forwards (position 5): Pedro 19.4, Canobbio 14.2, Luciano 9.8 (DATA.md's saved team); Memphis -0.1.
const [PEDRO, CANOBBIO, LUCIANO, MEMPHIS] = [94583, 102928, 80287, 85048];
const board: RoundBoard = {
  key: '2026-5', season: 2026, round: 5, closeAt: '2026-05-01T19:00:00.000Z', closed: true, changedAt: null,
  lists: { ranked: { 5: [LUCIANO, MEMPHIS] }, watch: { 5: [PEDRO, CANOBBIO] } },
  trust: { [LUCIANO]: 'alta', [MEMPHIS]: 'arriscado' },
  team: { formation: 3, players: [], captain: null, budget: 100 },
  people: { [PEDRO]: { name: 'Pedro', club: 262, position: 5 }, [CANOBBIO]: { name: 'Canobbio', club: 266, position: 5 }, [LUCIANO]: { name: 'Luciano', club: 276, position: 5 }, [MEMPHIS]: { name: 'Memphis', club: 264, position: 5 } },
  positions: { 5: 'Atacante' },
  final,
};
const later: RoundBoard = { ...board, key: '2026-6', round: 6, mistakes: [PEDRO], final: undefined };
const seed = (...bs: RoundBoard[]) => localStorage.setItem(`ct:${ROUNDS_KEY}`, JSON.stringify({ current: '2027-1', boards: Object.fromEntries(bs.map((b) => [b.key, b])) }));
const row = (id: number) => screen.getAllByTestId('frozen-row').find((r) => r.dataset.player === String(id))!;
const pts = (id: number) => final.scores[id]!.points.toFixed(2).replace('.', ',');

beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe('the round review', () => {
  it('scores land on the right cards; a notable who outscored a ranked player stands out; trust levels add up', () => {
    seed(board);
    render(<Archive copy={copy} now={now} roundKey="2026-5" />);
    fireEvent.click(screen.getByRole('tab', { name: 'Suas listas' }));
    for (const id of [PEDRO, CANOBBIO, LUCIANO, MEMPHIS]) expect(within(row(id)).getByTestId('frozen-score').textContent).toBe(`${pts(id)} pts`);
    expect(row(PEDRO).dataset.beat).toBe('true');
    expect(row(CANOBBIO).dataset.beat).toBe('true');
    expect(row(LUCIANO).dataset.beat).toBeUndefined();
    const sum = screen.getByTestId('trust-summary').textContent!;
    expect(sum).toContain(`Alta: ${pts(LUCIANO)} pontos em média (1 jogador que jogou)`);
    expect(sum).toContain(`Arriscado: ${pts(MEMPHIS)} pontos em média`);
    expect(englishWords(document.body.textContent ?? '')).toEqual([]);
  });

  it('a Post note flagged "erro" with one click shows on the lessons page and beside the notepad', () => {
    seed(board);
    render(<Archive copy={copy} now={now} roundKey="2026-5" />);
    fireEvent.click(screen.getByRole('tab', { name: 'Suas listas' }));
    expect(within(row(MEMPHIS)).queryByTestId('mistake')).toBeNull(); // no note, nothing to flag
    fireEvent.click(within(row(MEMPHIS)).getByRole('button', { name: '✎ Nota de depois' }));
    const field = within(row(MEMPHIS)).getByTestId('note-text');
    fireEvent.change(field, { target: { value: 'Pus ele por impulso, sem olhar o jogo.' } });
    fireEvent.blur(field);
    fireEvent.click(within(row(MEMPHIS)).getByTestId('mistake'));
    expect(within(row(MEMPHIS)).getByTestId('mistake').getAttribute('aria-pressed')).toBe('true');
    const saved = JSON.parse(localStorage.getItem(`ct:${ROUNDS_KEY}`)!) as Rounds;
    expect(saved.boards['2026-5']!.mistakes).toEqual([MEMPHIS]);
    cleanup();

    render(<LessonsPage copy={copy} now={now} />);
    const items = screen.getAllByTestId('lesson');
    expect(items).toHaveLength(1);
    expect(items[0]!.textContent).toContain('Rodada 5 de 2026');
    expect(items[0]!.textContent).toContain('Memphis');
    expect(items[0]!.textContent).toContain('Pus ele por impulso, sem olhar o jogo.');
    expect(englishWords(document.body.textContent ?? '')).toEqual([]);
    cleanup();

    render(<Board copy={copy} now={now} />);
    expect(within(screen.getByRole('region', { name: 'Suas últimas lições' })).getAllByTestId('lesson')).toHaveLength(1);
  });

  it('lessons come newest round first; a flag on an emptied note is left out; none means no box', () => {
    seed(board, later);
    localStorage.setItem(notesKeyOf('2026-5'), JSON.stringify({ [MEMPHIS]: { pre: '', live: '', post: 'velha' } }));
    localStorage.setItem(notesKeyOf('2026-6'), JSON.stringify({ [PEDRO]: { pre: '', live: '', post: 'nova' } }));
    const r = JSON.parse(localStorage.getItem(`ct:${ROUNDS_KEY}`)!) as Rounds;
    r.boards['2026-5']!.mistakes = [MEMPHIS, LUCIANO];
    expect(lessons(r).map((l) => l.text)).toEqual(['nova', 'velha']);
    localStorage.clear();
    render(<Board copy={copy} now={now} />);
    expect(screen.queryByRole('region', { name: 'Suas últimas lições' })).toBeNull();
  });
});
