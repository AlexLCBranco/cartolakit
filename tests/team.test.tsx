// CT-10: the team on the pitch — place and remove, the budget, the formation switch, one captain only.
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Board } from '../src/App';
import { FIXTURE_COPIED_AT } from '../src/data/copy';
import { LISTS_KEY, type Lists } from '../src/lists';
import { suggested } from '../src/ranking-rules';
import { addPlayer, changeFormation, money, newTeam, parseBudget, removeFromTeam, setCaptain, STARTING_BUDGET, TEAM_KEY, type Team } from '../src/team';
import { englishWords } from './english';
import { fixtureCopy } from './fixture-copy';

const copy = fixtureCopy();
const now = FIXTURE_COPIED_AT.getTime();
const byId = new Map(copy.players.map((p) => [p.id, p]));
const [GOL, LAT, ZAG, MEI, ATA, TEC] = [1, 2, 3, 4, 5, 6];
const top = (position: number, n: number) => suggested(copy, position, n);
const fill = (team: Team, players: { id: number; position: number }[]) => players.reduce((t, p) => addPlayer(t, p, byId, copy.positions).team, team);

beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe('team rules', () => {
  it('starts in Cartola\'s default formation with the budget from the rules file', () => {
    const t = newTeam(copy);
    expect(t.formation).toBe(4);
    expect(t.budget).toBe(STARTING_BUDGET);
    expect(STARTING_BUDGET).toBe(100);
  });

  it('places a player in a free place of his position and takes him off', () => {
    const [m] = top(MEI, 1);
    const r = addPlayer(newTeam(copy), m!, byId, copy.positions);
    expect(r.full).toBe(false);
    expect(r.team.players).toEqual([m!.id]);
    expect(removeFromTeam(r.team, m!.id).players).toEqual([]);
  });

  it('a full position takes nobody more: 4-4-2 has 2 attackers', () => {
    const atas = top(ATA, 3);
    const t = fill(newTeam(copy), atas.slice(0, 2));
    const r = addPlayer(t, atas[2]!, byId, copy.positions);
    expect(r.full).toBe(true);
    expect(r.team).toBe(t);
  });

  it('a formation change keeps who fits, in the order placed, and says who did not', () => {
    const atas = top(ATA, 2);
    const lats = top(LAT, 2);
    const t = fill(newTeam(copy), [...atas, ...lats]);
    const r = changeFormation({ ...t, captain: atas[1]!.id }, 5, byId, copy.positions); // 4-5-1: one attacker
    expect(r.team.players).toEqual([atas[0]!.id, ...lats.map((p) => p.id)]);
    expect(r.left).toEqual([atas[1]!.id]);
    expect(r.team.captain).toBeNull();
    const r2 = changeFormation(t, 1, byId, copy.positions); // 3-4-3: no full-backs
    expect(r2.left).toEqual(lats.map((p) => p.id));
  });

  it('one captain only, never the coach', () => {
    const [a, b] = top(MEI, 2);
    const [coach] = top(TEC, 1);
    let t = fill(newTeam(copy), [a!, b!, coach!]);
    t = setCaptain(t, a!.id, MEI, copy.positions);
    t = setCaptain(t, b!.id, MEI, copy.positions);
    expect(t.captain).toBe(b!.id);
    expect(setCaptain(t, coach!.id, TEC, copy.positions).captain).toBe(b!.id);
    expect(setCaptain(t, b!.id, MEI, copy.positions).captain).toBeNull();
  });

  it('adds up the price and what is left; over the budget is negative', () => {
    const atas = top(ATA, 2);
    const price = Math.round((atas[0]!.price + atas[1]!.price) * 100) / 100;
    const t = fill(newTeam(copy), atas);
    expect(money(t, byId)).toEqual({ price, budget: 100, left: Math.round((100 - price) * 100) / 100, over: false });
    expect(money({ ...t, budget: 1 }, byId).over).toBe(true);
  });

  it('reads a budget written the Brazilian way', () => {
    expect(parseBudget('104,37')).toBe(104.37);
    expect(parseBudget('100')).toBe(100);
    expect(parseBudget('cem')).toBeNull();
  });
});

describe('the pitch on the board', () => {
  const pitch = () => screen.getByTestId('pitch');
  const atas = top(ATA, 3);

  function withAtas() {
    const lists: Lists = { ranked: { [ATA]: atas.map((p) => p.id) }, watch: { [GOL]: top(GOL, 1).map((p) => p.id) } };
    localStorage.setItem(`ct:${LISTS_KEY}`, JSON.stringify(lists));
    render(<Board copy={copy} now={now} />);
    return within(screen.getByRole('region', { name: 'Atacante' })).getAllByTestId('rank-card');
  }

  it('a click on a card puts him on the pitch, marks him in the list; a click on him on the pitch takes him off', () => {
    const cards = withAtas();
    expect(within(pitch()).getAllByTestId('slot-empty')).toHaveLength(12); // 4-4-2 and the coach
    fireEvent.click(cards[0]!);
    const slot = within(pitch()).getByTestId('slot');
    expect(slot.textContent).toContain(atas[0]!.name);
    expect(cards[0]!.getAttribute('data-in-team')).toBe('true');
    expect(within(cards[0]!).getByTestId('team-button').textContent).toBe('No time ✓');
    fireEvent.click(within(slot).getByRole('button', { name: `Tirar ${atas[0]!.name} do time` }));
    expect(within(pitch()).queryAllByTestId('slot')).toHaveLength(0);
    expect(cards[0]!.getAttribute('data-in-team')).toBe('false');
  });

  it('a notable line puts him on the pitch too', () => {
    withAtas();
    const gk = within(screen.getByRole('region', { name: 'Goleiro' })).getByTestId('watch-card');
    fireEvent.click(gk);
    expect(within(pitch()).getByTestId('slot').getAttribute('data-player')).toBe(gk.getAttribute('data-player'));
  });

  it('says so when the position is full', () => {
    const cards = withAtas();
    for (const c of cards) fireEvent.click(c);
    expect(within(pitch()).getAllByTestId('slot')).toHaveLength(2);
    expect(screen.getByTestId('team-message').textContent).toBe('Não cabe mais ninguém de Atacante no 4-4-2. Tire alguém de Atacante do campo primeiro.');
  });

  it('turns red when over the budget', () => {
    const cards = withAtas();
    fireEvent.click(cards[0]!);
    expect(screen.getByTestId('money').getAttribute('data-over')).toBe('false');
    const budget = screen.getByRole('textbox', { name: 'Quanto você tem para gastar, em cartoletas' });
    fireEvent.change(budget, { target: { value: '1,00' } });
    fireEvent.blur(budget);
    expect(screen.getByTestId('money').getAttribute('data-over')).toBe('true');
    expect(screen.getByTestId('money-left').textContent).toContain('Passou');
    expect(JSON.parse(localStorage.getItem(`ct:${TEAM_KEY}`)!).budget).toBe(1);
  });

  it('a formation change says who left, and the rankings\' line follows it', () => {
    const cards = withAtas();
    fireEvent.click(cards[0]!);
    fireEvent.click(cards[1]!);
    fireEvent.change(screen.getByRole('combobox', { name: 'Formação do time' }), { target: { value: '5' } });
    expect(screen.getByTestId('team-message').textContent).toBe(`${atas[1]!.name} saiu do time: não cabe no 4-5-1.`);
    expect(within(screen.getByRole('region', { name: 'Atacante' })).getByTestId('starters-line').textContent).toBe('Acima: o titular no 4-5-1');
  });

  it('one captain at a time, marked on the pitch', () => {
    const cards = withAtas();
    fireEvent.click(cards[0]!);
    fireEvent.click(cards[1]!);
    const caps = within(pitch()).getAllByTestId('captain');
    fireEvent.click(caps[0]!);
    fireEvent.click(caps[1]!);
    expect(within(pitch()).getAllByTestId('captain').map((c) => c.getAttribute('aria-pressed'))).toEqual(['false', 'true']);
  });

  it('the big pitch opens and closes with Esc, and nothing on it is English', () => {
    withAtas();
    fireEvent.click(screen.getByRole('button', { name: 'Ver campo grande' }));
    expect(screen.getByTestId('pitch-big')).toBeTruthy();
    expect(englishWords(screen.getByRole('region', { name: 'Seu time' }).textContent ?? '')).toEqual([]);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByTestId('pitch-big')).toBeNull();
  });
});

// Unused-position guard: the ids above are Cartola's (DATA.md, question 2).
it('position ids match the copy', () => {
  expect([GOL, LAT, ZAG, MEI, ATA, TEC].map((id) => copy.positions[id]?.abbr)).toEqual(['gol', 'lat', 'zag', 'mei', 'ata', 'tec']);
});
