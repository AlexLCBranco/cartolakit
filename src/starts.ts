// CT-15: who is confirmed to start. Cartola's status words (Provável, Dúvida…) are on every card already; this is the
// user's own check in the last hour. Clubs post their lineup as a picture on X about an hour before kickoff, and X's
// data is paid, so the user ticks the starters by hand, club by club. The app asks only for the games whose lineup
// comes out before the market closes (CT-4's mark). Once a club has a tick, every listed player of it who is not
// ticked is flagged; a flagged player in the team points to the next out of his position (CT-6) as the swap.
import xList from './data/club-x.json';
import type { Copy, Player } from './data/copy';
import { lineupBeforeClose } from './games';
import type { Lists } from './lists';

export const STARTS_KEY = 'starts:v1';

export interface Starts {
  /** The round the ticks belong to ("2027-1"); ticks of another round are dropped. */
  round: string;
  /** Club id → the ids of the players ticked as starters. */
  ticked: Record<string, number[]>;
}

export const roundKey = (copy: Pick<Copy, 'season' | 'round'>) => `${copy.season}-${copy.round}`;
export const noStarts = (copy: Pick<Copy, 'season' | 'round'>): Starts => ({ round: roundKey(copy), ticked: {} });
/** The saved ticks if they are this round's, or none. */
export const startsFor = (saved: Starts | null, copy: Pick<Copy, 'season' | 'round'>): Starts => (saved && saved.round === roundKey(copy) ? saved : noStarts(copy));

export function toggleStart(s: Starts, club: number, id: number): Starts {
  const now = s.ticked[club] ?? [];
  return { ...s, ticked: { ...s.ticked, [club]: now.includes(id) ? now.filter((x) => x !== id) : [...now, id] } };
}

/** The clubs whose game shows its lineup before the market closes: only those are asked for ticks. */
export function clubsToCheck(copy: Pick<Copy, 'games' | 'marketClose'>): Set<number> {
  const out = new Set<number>();
  for (const g of copy.games) if (g.valid && lineupBeforeClose(g, copy.marketClose)) out.add(g.home).add(g.away);
  return out;
}

/** Has the user ticked anyone of this club yet? */
export const clubChecked = (s: Starts, club: number) => (s.ticked[club] ?? []).length > 0;

/** Flagged: his club was checked and he was not ticked. */
export function isFlagged(s: Starts, toCheck: ReadonlySet<number>, p: Pick<Player, 'id' | 'club'>): boolean {
  return toCheck.has(p.club) && clubChecked(s, p.club) && !(s.ticked[p.club] ?? []).includes(p.id);
}

/** The user's ranked players, then his notables, of one club. */
export function listedOf(lists: Lists, byId: ReadonlyMap<number, Player>, club: number): Player[] {
  const ids = [...Object.values(lists.ranked).flat(), ...Object.values(lists.watch).flat()];
  return [...new Set(ids)].map((id) => byId.get(id)).filter((p): p is Player => p !== undefined && p.club === club);
}

/**
 * The swap for a flagged starter: the next out of his position (CT-6), the first ranked player under the starters'
 * line. If that one is already in the team or flagged too, the next one down.
 */
export function swapFor(p: Pick<Player, 'position'>, lists: Lists, starters: number | null, team: readonly number[], flagged: (id: number) => boolean): number | null {
  if (starters === null) return null;
  const ranked = lists.ranked[p.position] ?? [];
  return ranked.slice(starters).find((id) => !team.includes(id) && !flagged(id)) ?? null;
}

const X: Record<string, { x: string }> = xList.clubs;
/** The club's profile on X, where it posts its lineup; null when we have no checked address. */
export const xProfile = (club: number): string | null => (X[club] ? `https://x.com/${X[club].x}` : null);
