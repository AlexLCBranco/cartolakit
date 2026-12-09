// CT-19: the result of a past round. The total must equal Cartola's own total for a saved 2026 team.
import { readFileSync } from 'node:fs';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Archive } from '../src/Archive';
import { FIXTURE_COPIED_AT } from '../src/data/copy';
import { makeRoundFile } from '../src/data/round-files';
import { roundResult } from '../src/results';
import { ROUNDS_KEY, type RoundBoard } from '../src/rounds';
import { englishWords } from './english';
import { fixtureCopy } from './fixture-copy';

const read = (f: string) => JSON.parse(readFileSync(`fixtures/2026/${f}`, 'utf8'));
/** One real team's round 5 (DATA.md, question 6): its lineup after Cartola's swaps, its captain and Cartola's total. */
const saved = read('time/exemplo_rodada5.json') as { atletas: { atleta_id: number; posicao_id: number; clube_id: number; apelido: string; pontos_num: number }[]; capitao_id: number; pontos: number; esquema_id: number };
const final = makeRoundFile(2026, 5, read('partidas/5.json').partidas, read('pontuados/5.json'));
const team = { formation: saved.esquema_id, players: saved.atletas.map((a) => a.atleta_id), captain: saved.capitao_id, budget: 100 };
const copy = fixtureCopy();
const now = FIXTURE_COPIED_AT.getTime();

const board: RoundBoard = {
  key: '2026-5', season: 2026, round: 5, closeAt: '2026-05-01T19:00:00.000Z', closed: true, changedAt: null,
  lists: { ranked: {}, watch: {} }, trust: {}, team, final,
  people: Object.fromEntries(saved.atletas.map((a) => [a.atleta_id, { name: a.apelido, club: a.clube_id, position: a.posicao_id }])),
  abbrs: Object.fromEntries(Object.entries(copy.positions).map(([id, p]) => [id, p.abbr])),
};
/**
 * The one difference found (DATA.md, question 7): Cartola's team page gave this team's coach 9.15, its round scores
 * give him 9.9 (RULES.md's coach formula gives 9.9 too). Every other player's score is the same in both.
 */
const COACH = 99366;
const coachGap = final.scores[COACH]!.points - saved.atletas.find((a) => a.atleta_id === COACH)!.pontos_num;
const seed = (b: RoundBoard) => localStorage.setItem(`ct:${ROUNDS_KEY}`, JSON.stringify({ current: '2027-1', boards: { [b.key]: b } }));

beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe('the round\'s result', () => {
  it('the total equals Cartola\'s total for a saved 2026 team, but for the coach\'s score that Cartola gives two ways', () => {
    for (const a of saved.atletas) if (a.atleta_id !== COACH) expect(final.scores[a.atleta_id]?.points ?? 0).toBe(a.pontos_num);
    expect(coachGap).toBeCloseTo(0.75, 5);
    const r = roundResult(team, final);
    expect(r.total - coachGap).toBeCloseTo(saved.pontos, 2);
    const cap = r.lines.find((l) => l.captain)!;
    expect(cap.counted).toBeCloseTo(cap.points! * 1.5, 5);
    expect(r.lines).toHaveLength(12);
  });

  it('a player with no score counts 0 and says he did not play', () => {
    const r = roundResult({ players: [999999], captain: 999999 }, final);
    expect(r.lines[0]).toEqual({ id: 999999, points: null, captain: true, counted: 0 });
    expect(r.total).toBe(0);
  });

  it('shows the team with every score, the captain\'s multiplied score and the total; the summary is kept', () => {
    seed(board);
    render(<Archive copy={copy} now={now} roundKey="2026-5" />);
    const round = screen.getByTestId('archived-round');
    expect(within(round).getByRole('tab', { name: 'Resultado' }).getAttribute('aria-selected')).toBe('true');
    expect(within(round).getAllByTestId('result-slot')).toHaveLength(12);
    const cap = final.scores[saved.capitao_id]!.points;
    expect(within(round).getByTestId('result-captain').textContent).toContain(`${cap.toFixed(2).replace('.', ',')} × 1,5 = ${(cap * 1.5).toFixed(2).replace('.', ',')}`);
    expect(within(round).getByTestId('result-total').textContent).toBe(`${(saved.pontos + coachGap).toFixed(2).replace('.', ',')} pontos`);
    expect(within(round).getAllByTestId('result-points').filter((p) => p.textContent === 'Não jogou')).toHaveLength(1);
    fireEvent.change(within(round).getByTestId('round-summary'), { target: { value: 'Canobbio salvou 🙌' } });
    expect(JSON.parse(localStorage.getItem(`ct:${ROUNDS_KEY}`)!).boards['2026-5'].summary).toBe('Canobbio salvou 🙌');
    expect(englishWords(document.body.textContent ?? '')).toEqual([]);
    cleanup();
    render(<Archive copy={copy} now={now} roundKey="2026-5" />);
    expect((screen.getByTestId('round-summary') as HTMLTextAreaElement).value).toBe('Canobbio salvou 🙌');
  });
});
