// CT-12: the luxury reserve ranking, with no screen code. A seventh list, any position, in the user's order. A player
// on it stays in his position's ranking too: the same player, so the same note and trust mark. Each one says whether
// the current team lets him be the luxury reserve, by the bench rules (src/bench.ts, from the rules file).
import type { Copy, Player } from './data/copy';
import type { Lists } from './lists';
import { benchOf, benchPositions, priceProblem, type PriceProblem } from './bench';
import { formationById } from './ranking-rules';
import type { Team } from './team';

export const luxuryList = (lists: Lists): number[] => lists.luxury ?? [];

/** The RL button: on the list → off; otherwise to the bottom of it. */
export function toggleLuxury(lists: Lists, id: number): Lists {
  const now = luxuryList(lists);
  return { ...lists, luxury: now.includes(id) ? now.filter((x) => x !== id) : [...now, id] };
}

/** A drag inside the list: `id` goes to `toIndex`. */
export function moveLuxury(lists: Lists, id: number, toIndex: number): Lists {
  const rest = luxuryList(lists).filter((x) => x !== id);
  rest.splice(Math.max(0, Math.min(toIndex, rest.length)), 0, id);
  return { ...lists, luxury: rest };
}

export type LuxuryStatus =
  | { usable: true; starters: Player[]; pushesOff: Player | null }
  | { usable: false; why: 'starter' | 'no-place' | 'no-starters'; starters: Player[]; pushesOff: null }
  | { usable: false; why: 'price'; problem: PriceProblem; starters: Player[]; pushesOff: Player | null };

/** Can he be the luxury reserve with this team? Also: the starters he could replace, and the reserve he would push off. */
export function luxuryStatus(p: Player, team: Team, copy: Pick<Copy, 'positions'>, byId: ReadonlyMap<number, Player>): LuxuryStatus {
  const starters = team.players.map((id) => byId.get(id)).filter((s): s is Player => s?.position === p.position);
  if (team.players.includes(p.id)) return { usable: false, why: 'starter', starters, pushesOff: null };
  if (!benchPositions(formationById(team.formation), copy.positions).includes(p.position)) return { usable: false, why: 'no-place', starters, pushesOff: null };
  if (starters.length === 0) return { usable: false, why: 'no-starters', starters, pushesOff: null };
  const there = benchOf(team).map((id) => byId.get(id)).find((r) => r?.position === p.position && r.id !== p.id) ?? null;
  const problem = priceProblem(p, team, byId, true);
  if (problem) return { usable: false, why: 'price', problem, starters, pushesOff: there };
  return { usable: true, starters, pushesOff: there };
}

/** The first card of the list the team lets in: the one offered for the luxury place on the bench. */
export function firstUsable(lists: Lists, team: Team, copy: Pick<Copy, 'positions'>, byId: ReadonlyMap<number, Player>): Player | null {
  for (const id of luxuryList(lists)) {
    const p = byId.get(id);
    if (p && luxuryStatus(p, team, copy, byId).usable) return p;
  }
  return null;
}
