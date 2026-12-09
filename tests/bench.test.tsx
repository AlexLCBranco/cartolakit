// CT-11: the bench. One test per bench rule of the rules file that planning uses, and a starter change that breaks a
// reserve. (The two rules about when a reserve comes in, after the games, belong to the round's result, not here.)
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Board } from '../src/App';
import { benchAfterFormation, benchOf, benchPositions, BENCH_RULES, priceProblem, putOnBench, removeFromBench, setLuxury, type BenchRules } from '../src/bench';
import { FIXTURE_COPIED_AT, type Player } from '../src/data/copy';
import { LISTS_KEY, type Lists } from '../src/lists';
import { formationById } from '../src/ranking-rules';
import { addPlayer, newTeam, type Team } from '../src/team';
import { englishWords } from './english';
import { fixtureCopy, storedBoard } from './fixture-copy';

const copy = fixtureCopy();
const now = FIXTURE_COPIED_AT.getTime();
const byId = new Map(copy.players.map((p) => [p.id, p]));
const [GOL, LAT, ZAG, MEI, ATA, TEC] = [1, 2, 3, 4, 5, 6];
const f442 = formationById(4);
/** A position's players from the dearest down, with prices all different. */
const byPrice = (position: number) => {
  const seen = new Set<number>();
  return copy.players.filter((p) => p.position === position).sort((a, b) => b.price - a.price).filter((p) => !seen.has(p.price) && seen.add(p.price));
};
const fill = (team: Team, players: Player[]) => players.reduce((t, p) => addPlayer(t, p, byId, copy.positions).team, team);
const rules = (patch: Partial<BenchRules>): BenchRules => ({ ...BENCH_RULES, ...patch });
const priceRule = BENCH_RULES.priceRule!;

beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe('bench rules from the rules file', () => {
  it('the rules file has the owner\'s price rule', () => {
    expect(priceRule.reserveMaxPrice).toBe('cheapestStarterOfSamePosition');
    expect(priceRule.samePriceAllowed).toBe(true);
  });

  it('maxReserves: no more places than the file allows', () => {
    expect(BENCH_RULES.maxReserves).toBe(5);
    expect(benchPositions(f442, copy.positions)).toEqual([GOL, LAT, ZAG, MEI, ATA]);
    expect(benchPositions(f442, copy.positions, rules({ maxReserves: 3 }))).toHaveLength(3);
  });

  it('onePerFormationPosition: a place per position the formation plays; a second reserve takes the place', () => {
    expect(benchPositions(formationById(1), copy.positions)).toEqual([GOL, ZAG, MEI, ATA]); // 3-4-3: no full-backs
    const [a, b] = byPrice(MEI);
    let t = putOnBench(newTeam(copy), a!, f442, byId, copy.positions);
    t = setLuxury(t, a!.id);
    t = putOnBench(t, b!, f442, byId, copy.positions);
    expect(benchOf(t)).toEqual([b!.id]);
    expect(t.luxury).toBeNull();
  });

  it('coachReserve: no coach on the bench unless the file says so', () => {
    expect(BENCH_RULES.coachReserve).toBe(false);
    const [coach] = byPrice(TEC);
    expect(benchOf(putOnBench(newTeam(copy), coach!, f442, byId, copy.positions))).toEqual([]);
    expect(benchPositions(f442, copy.positions, rules({ coachReserve: true, maxReserves: 6 }))).toContain(TEC);
  });

  describe('priceRule', () => {
    const [dear, mid, cheap] = byPrice(ATA);
    const team = fill(newTeam(copy), [mid!]);

    it('a reserve may not cost more than the cheapest starter of his position', () => {
      expect(priceProblem(dear!, team, byId)?.cheapest.id).toBe(mid!.id);
      expect(priceProblem(cheap!, team, byId)).toBeNull();
      // Two starters: the cheapest one counts.
      const two = fill(newTeam(copy), [dear!, cheap!]);
      expect(priceProblem(mid!, two, byId)?.cheapest.id).toBe(cheap!.id);
    });

    it('samePriceAllowed: the same price is fine; with false it is not', () => {
      const same = { ...mid!, id: -1 };
      expect(priceProblem(same, team, byId)).toBeNull();
      expect(priceProblem(same, team, byId, false, rules({ priceRule: { ...priceRule, samePriceAllowed: false } }))).not.toBeNull();
    });

    it('appliesToLuxuryReserve: the luxury reserve too, unless the file says no', () => {
      expect(priceProblem(dear!, team, byId, true)).not.toBeNull();
      expect(priceProblem(dear!, team, byId, true, rules({ priceRule: { ...priceRule, appliesToLuxuryReserve: false } }))).toBeNull();
    });

    it('no rule in the file: nothing is checked', () => {
      expect(priceProblem(dear!, team, byId, false, rules({ priceRule: null }))).toBeNull();
    });

    it('no starter of his position yet: nobody to compare with', () => {
      expect(priceProblem(dear!, newTeam(copy), byId)).toBeNull();
    });
  });

  it('a reserve put on the pitch leaves the bench; a formation without his position sends him off', () => {
    const [m] = byPrice(MEI);
    const [l] = byPrice(LAT);
    let t = putOnBench(putOnBench(newTeam(copy), m!, f442, byId, copy.positions), l!, f442, byId, copy.positions);
    t = addPlayer(t, m!, byId, copy.positions).team;
    expect(benchOf(t)).toEqual([l!.id]);
    const r = benchAfterFormation(t, formationById(1), byId, copy.positions);
    expect(r.left).toEqual([l!.id]);
    expect(benchOf(removeFromBench(t, l!.id))).toEqual([]);
  });
});

describe('the bench on the board', () => {
  const atas = byPrice(ATA).slice(0, 12);
  const [dear, mid, cheap, cheaper] = [atas[0]!, atas[4]!, atas[8]!, atas[11]!];

  function board() {
    const lists: Lists = { ranked: { [ATA]: [dear.id, mid.id, cheap.id, cheaper.id] }, watch: {} };
    localStorage.setItem(`ct:${LISTS_KEY}`, JSON.stringify(lists));
    render(<Board copy={copy} now={now} />);
    return within(screen.getByRole('region', { name: 'Atacante' })).getAllByTestId('rank-card');
  }
  const bench = () => screen.getByTestId('bench');

  it('nothing is placed by itself; a click lists the ranking in order, the too dear ones greyed with the reason', () => {
    const cards = board();
    expect(within(bench()).getAllByTestId('bench-empty')).toHaveLength(5);
    fireEvent.click(cards[1]!); // mid starts
    fireEvent.click(within(bench()).getByRole('button', { name: '+ Atacante' }));
    const options = within(screen.getByTestId('bench-chooser')).getAllByTestId('bench-option');
    expect(options.map((o) => o.getAttribute('data-player'))).toEqual([dear.id, cheap.id, cheaper.id].map(String));
    expect((options[0] as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByTestId('option-reason').textContent).toContain(`${mid.name} é o titular mais barato de Atacante`);
    fireEvent.click(options[1]!);
    expect(within(bench()).getByTestId('bench-place').getAttribute('data-player')).toBe(String(cheap.id));
    expect(storedBoard().team.bench).toEqual([cheap.id]);
    expect(englishWords(bench().textContent ?? '')).toEqual([]);
  });

  it('a starter change that breaks a reserve turns his place red at once, with the reason', () => {
    const cards = board();
    fireEvent.click(cards[1]!); // mid starts
    fireEvent.click(within(bench()).getByRole('button', { name: '+ Atacante' }));
    fireEvent.click(within(screen.getByTestId('bench-chooser')).getAllByTestId('bench-option')[1]!); // cheap on the bench
    expect(within(bench()).getByTestId('bench-place').getAttribute('data-bad')).toBe('false');
    fireEvent.click(cards[3]!); // cheaper starts too: now the cheapest starter costs less than the reserve
    expect(within(bench()).getByTestId('bench-place').getAttribute('data-bad')).toBe('true');
    expect(within(bench()).getByTestId('bench-reason').textContent).toContain(`${cheaper.name} é o titular mais barato de Atacante`);
    fireEvent.click(within(screen.getByTestId('pitch')).getByRole('button', { name: `Tirar ${cheaper.name} do time` }));
    expect(within(bench()).getByTestId('bench-place').getAttribute('data-bad')).toBe('false');
  });

  it('one luxury reserve, marked RL', () => {
    board();
    fireEvent.click(within(bench()).getByRole('button', { name: '+ Atacante' }));
    fireEvent.click(within(screen.getByTestId('bench-chooser')).getAllByTestId('bench-option')[0]!);
    fireEvent.click(within(bench()).getByTestId('luxury'));
    expect(within(bench()).getByTestId('luxury').getAttribute('aria-pressed')).toBe('true');
    expect(storedBoard().team.luxury).toBe(dear.id);
  });
});
