// CT-10: the user's team on the pitch, with no screen code. A click on a card puts the player in the first free
// place of his position; the places per position come from the formation in the rules file (CT-2), never from code.
// The budget is typed by the user (it differs per person); the rules file gives the season's starting budget.
import rules from '../rules/cartola-rules.json';
import type { Copy, Player } from './data/copy';
import { formationById, FORMATIONS, startersIn, type Formation } from './ranking-rules';

export interface Team {
  /** An id of the rules file's formations. */
  formation: number;
  /** Player ids, in the order they were put on the pitch. */
  players: number[];
  captain: number | null;
  /** What the user has to spend, in cartoletas. */
  budget: number;
  /** CT-11: the reserves (player ids, one per position). Missing on teams saved before the bench. */
  bench?: number[];
  /** CT-11: the bench player marked as the luxury reserve. */
  luxury?: number | null;
}

export const TEAM_KEY = 'team:v1';
export const STARTING_BUDGET: number = rules.startingBudget;
export const CAPTAIN_MULTIPLIER: number = rules.captainMultiplier;

export const newTeam = (copy: Pick<Copy, 'defaultFormation'>): Team => ({
  formation: (formationById(copy.defaultFormation) ?? FORMATIONS[0])?.id ?? 0,
  players: [],
  captain: null,
  budget: STARTING_BUDGET,
});

type Positions = Copy['positions'];
const abbrOf = (positions: Positions, position: number) => positions[position]?.abbr ?? '';

/** The coach's position: Cartola calls it "tec". The coach cannot be captain (RULES.md, "The captain"). */
export const isCoach = (positions: Positions, position: number) => abbrOf(positions, position) === 'tec';

/** How many places the formation has for this position. */
export const placesFor = (formation: Formation | null, positions: Positions, position: number) => startersIn(formation, abbrOf(positions, position)) ?? 0;

export type AddResult = { team: Team; full: false } | { team: Team; full: true };

/** Puts a player in the first free place of his position; a full position leaves the team as it was. */
export function addPlayer(team: Team, p: Pick<Player, 'id' | 'position'>, byId: ReadonlyMap<number, Pick<Player, 'position'>>, positions: Positions): AddResult {
  if (team.players.includes(p.id)) return { team, full: false };
  const places = placesFor(formationById(team.formation), positions, p.position);
  const taken = team.players.filter((id) => byId.get(id)?.position === p.position).length;
  if (taken >= places) return { team, full: true };
  // CT-11: a reserve put on the pitch leaves the bench.
  const onBench = team.bench?.includes(p.id) ?? false;
  const bench = onBench ? { bench: team.bench!.filter((x) => x !== p.id), luxury: team.luxury === p.id ? null : team.luxury ?? null } : {};
  return { team: { ...team, ...bench, players: [...team.players, p.id] }, full: false };
}

export function removeFromTeam(team: Team, id: number): Team {
  return { ...team, players: team.players.filter((x) => x !== id), captain: team.captain === id ? null : team.captain };
}

/** One captain only: picking one replaces the last; picking him again takes the armband off. The coach never. */
export function setCaptain(team: Team, id: number, position: number, positions: Positions): Team {
  if (!team.players.includes(id) || isCoach(positions, position)) return team;
  return { ...team, captain: team.captain === id ? null : id };
}

/** Changes the formation; keeps, per position, the first players placed who still fit, and says who did not. */
export function changeFormation(team: Team, formationId: number, byId: ReadonlyMap<number, Pick<Player, 'position'>>, positions: Positions): { team: Team; left: number[] } {
  const formation = formationById(formationId);
  if (!formation) return { team, left: [] };
  const count: Record<number, number> = {};
  const kept: number[] = [];
  const left: number[] = [];
  for (const id of team.players) {
    const position = byId.get(id)?.position;
    if (position === undefined) continue;
    count[position] = (count[position] ?? 0) + 1;
    (count[position] <= placesFor(formation, positions, position) ? kept : left).push(id);
  }
  const captain = team.captain !== null && kept.includes(team.captain) ? team.captain : null;
  return { team: { ...team, formation: formation.id, players: kept, captain }, left };
}

/** The team's price, the budget and what is left (negative = over budget). */
export function money(team: Team, byId: ReadonlyMap<number, Pick<Player, 'price'>>) {
  const price = team.players.reduce((sum, id) => sum + (byId.get(id)?.price ?? 0), 0);
  const left = Math.round((team.budget - price) * 100) / 100;
  return { price: Math.round(price * 100) / 100, budget: team.budget, left, over: left < 0 };
}

/** "104,37" or "104.37" → 104.37; anything else → null. */
export function parseBudget(text: string): number | null {
  const t = text.trim().replace(/\s/g, '').replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(t)) return null;
  return Number(t);
}

/** CT-15: puts `into` in `out`'s place on the pitch (same position). The armband does not move to the new player. */
export function swapPlayer(team: Team, out: number, into: number): Team {
  if (!team.players.includes(out) || team.players.includes(into)) return team;
  return { ...team, players: team.players.map((id) => (id === out ? into : id)), captain: team.captain === out ? null : team.captain };
}
