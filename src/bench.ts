// CT-11: the bench, with no screen code. One place per position of the formation (no coach), a mark for the luxury
// reserve, and the price rule checked against the starters on the pitch. Every rule comes from the rules file (CT-2,
// RULES.md "The bench"), never from code: a rule the file does not have (null) is not checked.
import rules from '../rules/cartola-rules.json';
import type { Copy, Player } from './data/copy';
import { startersIn, type Formation } from './ranking-rules';
import type { Team } from './team';

export interface PriceRule {
  /** The only value RULES.md has: a reserve may not cost more than the cheapest starter of his position. */
  reserveMaxPrice: 'cheapestStarterOfSamePosition';
  samePriceAllowed: boolean;
  appliesToLuxuryReserve: boolean;
  source: string;
}

export interface BenchRules {
  maxReserves: number;
  onePerFormationPosition: boolean;
  coachReserve: boolean;
  priceRule: PriceRule | null;
}

export const BENCH_RULES: BenchRules = rules.bench as BenchRules;

type Positions = Copy['positions'];
type Priced = Pick<Player, 'id' | 'position' | 'price' | 'name'>;

export const benchOf = (team: Team): number[] => team.bench ?? [];
export const luxuryOf = (team: Team): number | null => team.luxury ?? null;

/** The positions that get a bench place: those the formation plays, the coach only if the rules allow, at most maxReserves. */
export function benchPositions(formation: Formation | null, positions: Positions, r: BenchRules = BENCH_RULES): number[] {
  return Object.entries(positions)
    .filter(([, p]) => (startersIn(formation, p.abbr) ?? 0) > 0 && (r.coachReserve || p.abbr !== 'tec'))
    .map(([id]) => Number(id))
    .sort((a, b) => a - b)
    .slice(0, r.maxReserves);
}

/** Puts a player on the bench place of his position; with one place per position, he takes the place of the one there. */
export function putOnBench(team: Team, p: Pick<Player, 'id' | 'position'>, formation: Formation | null, byId: ReadonlyMap<number, Pick<Player, 'position'>>, positions: Positions, r: BenchRules = BENCH_RULES): Team {
  if (team.players.includes(p.id) || benchOf(team).includes(p.id)) return team;
  if (!benchPositions(formation, positions, r).includes(p.position)) return team;
  const out = r.onePerFormationPosition ? benchOf(team).filter((id) => byId.get(id)?.position === p.position) : [];
  if (!r.onePerFormationPosition && benchOf(team).length >= r.maxReserves) return team;
  const bench = [...benchOf(team).filter((id) => !out.includes(id)), p.id];
  const luxury = out.includes(luxuryOf(team) ?? -1) ? null : luxuryOf(team);
  return { ...team, bench, luxury };
}

export function removeFromBench(team: Team, id: number): Team {
  if (!benchOf(team).includes(id)) return team;
  return { ...team, bench: benchOf(team).filter((x) => x !== id), luxury: luxuryOf(team) === id ? null : luxuryOf(team) };
}

/** One luxury reserve, and only a player on the bench; clicking him again takes the mark off. */
export function setLuxury(team: Team, id: number): Team {
  if (!benchOf(team).includes(id)) return team;
  return { ...team, luxury: luxuryOf(team) === id ? null : id };
}

/** After a formation change: the reserves whose position has no place any more leave the bench. */
export function benchAfterFormation(team: Team, formation: Formation | null, byId: ReadonlyMap<number, Pick<Player, 'position'>>, positions: Positions, r: BenchRules = BENCH_RULES): { team: Team; left: number[] } {
  const places = benchPositions(formation, positions, r);
  const left = benchOf(team).filter((id) => !places.includes(byId.get(id)?.position ?? -1));
  return { team: left.reduce(removeFromBench, team), left };
}

export interface PriceProblem {
  /** The cheapest starter of his position, whom the reserve may not cost more than. */
  cheapest: Priced;
  samePriceAllowed: boolean;
}

/**
 * Does this player break the price rule as a reserve, against the starters on the pitch now? Null when he does not,
 * when the rule is not in the rules file, when it does not apply to the luxury reserve, or when his position has no
 * starter yet (there is nobody to compare with).
 */
export function priceProblem(p: Priced, team: Team, byId: ReadonlyMap<number, Priced>, luxury = false, r: BenchRules = BENCH_RULES): PriceProblem | null {
  const rule = r.priceRule;
  if (!rule || rule.reserveMaxPrice !== 'cheapestStarterOfSamePosition') return null;
  if (luxury && !rule.appliesToLuxuryReserve) return null;
  const starters = team.players.map((id) => byId.get(id)).filter((s): s is Priced => s?.position === p.position);
  if (starters.length === 0) return null;
  const cheapest = starters.reduce((a, b) => (b.price < a.price ? b : a));
  const bad = rule.samePriceAllowed ? p.price > cheapest.price : p.price >= cheapest.price;
  return bad ? { cheapest, samePriceAllowed: rule.samePriceAllowed } : null;
}
