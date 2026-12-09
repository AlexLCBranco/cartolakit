// CT-6: the power rankings' rules, with no screen code. A drag moves a card inside a list or between a position's
// ranking and its notable players (CT-7); the line under the starters comes from the formation in the rules file
// (CT-2), never from code; "começar com 10 sugeridos" fills an empty ranking.
import rules from '../rules/cartola-rules.json';
import type { Copy, Player } from './data/copy';
import type { Lists } from './lists';

export type ListKind = 'ranked' | 'watch';

export interface Formation {
  id: number;
  name: string;
  /** Players per position, by Cartola's position abbreviation (gol, lat, zag, mei, ata, tec). */
  [abbr: string]: number | string;
}

export const FORMATIONS: readonly Formation[] = rules.formations;

export const formationById = (id: number | null): Formation | null => FORMATIONS.find((f) => f.id === id) ?? null;

/** How many starters the formation has in a position (by its abbreviation), or null when the formation is unknown. */
export function startersIn(formation: Formation | null, abbr: string): number | null {
  if (!formation) return null;
  const n = formation[abbr];
  return typeof n === 'number' ? n : null;
}

/**
 * Moves one player: to `toIndex` of the `to` list of the same position (a drag). The player leaves the list he was
 * on, so he is never on two lists. Out-of-range indexes go to the end.
 */
export function movePlayer(lists: Lists, position: number, id: number, to: ListKind, toIndex: number): Lists {
  const take = (ids: number[] | undefined) => (ids ?? []).filter((x) => x !== id);
  const ranked = take(lists.ranked[position]);
  const watch = take(lists.watch[position]);
  const target = to === 'ranked' ? ranked : watch;
  target.splice(Math.max(0, Math.min(toIndex, target.length)), 0, id);
  return { ...lists, ranked: { ...lists.ranked, [position]: ranked }, watch: { ...lists.watch, [position]: watch } };
}

/** Takes a player off both lists of his position. */
export function removePlayer(lists: Lists, position: number, id: number): Lists {
  const take = (ids: number[] | undefined) => (ids ?? []).filter((x) => x !== id);
  return { ...lists, ranked: { ...lists.ranked, [position]: take(lists.ranked[position]) }, watch: { ...lists.watch, [position]: take(lists.watch[position]) } };
}

/** The status id Cartola calls "Provável" (DATA.md: 7 in 2026), read from the copy, not from code. */
export const probableStatus = (copy: Pick<Copy, 'statuses'>): number | null => {
  const hit = Object.entries(copy.statuses).find(([, name]) => name.normalize('NFC').toLowerCase() === 'provável');
  return hit ? Number(hit[0]) : null;
};

/** The ten highest averages among the position's probable starters (ties: more games, then the name). */
export function suggested(copy: Pick<Copy, 'statuses' | 'players'>, position: number, count = 10): Player[] {
  const probable = probableStatus(copy);
  return copy.players
    .filter((p) => p.position === position && p.status === probable)
    .sort((a, b) => b.average - a.average || b.games - a.games || a.name.localeCompare(b.name, 'pt-BR'))
    .slice(0, count);
}

/** Puts the suggested players in an empty ranking, in that order (off the notables if they were there). */
export function startWithSuggested(lists: Lists, position: number, players: readonly Pick<Player, 'id'>[]): Lists {
  if ((lists.ranked[position] ?? []).length > 0) return lists;
  const ids = players.map((p) => p.id);
  return {
    ...lists,
    ranked: { ...lists.ranked, [position]: ids },
    watch: { ...lists.watch, [position]: (lists.watch[position] ?? []).filter((x) => !ids.includes(x)) },
  };
}
