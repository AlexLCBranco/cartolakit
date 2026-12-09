// The user's lists, per position: the ranking (CT-6) and the notable players (CT-7). The player browser (CT-5) fills
// them: the star sends a player to the notables, the other button to the ranking. A player is on at most one of the
// two lists of his position, so nobody is added twice. Until sign-in (CT-22) they live in the browser.

export interface Lists {
  /** Position id → player ids, in the user's order. */
  ranked: Record<string, number[]>;
  /** Position id → player ids of the notable players. */
  watch: Record<string, number[]>;
  /** CT-12: the luxury reserve ranking, any position, in the user's order. Missing on lists saved before it. */
  luxury?: number[];
}

export const EMPTY_LISTS: Lists = { ranked: {}, watch: {} };
export const LISTS_KEY = 'lists:v1';

type P = { id: number; position: number };
export type Where = 'ranked' | 'watch' | null;

export function whereIs(lists: Lists, p: P): Where {
  if (lists.ranked[p.position]?.includes(p.id)) return 'ranked';
  if (lists.watch[p.position]?.includes(p.id)) return 'watch';
  return null;
}

const without = (ids: number[] | undefined, id: number) => (ids ?? []).filter((x) => x !== id);

/** Star: on the notables → off; on no list → onto the notables. A ranked player stays ranked. */
export function toggleWatch(lists: Lists, p: P): Lists {
  const where = whereIs(lists, p);
  if (where === 'ranked') return lists;
  const watch = where === 'watch' ? without(lists.watch[p.position], p.id) : [...(lists.watch[p.position] ?? []), p.id];
  return { ...lists, watch: { ...lists.watch, [p.position]: watch } };
}

/** Rank: ranked → off; otherwise to the bottom of the ranking (and off the notables if he was there). */
export function toggleRanked(lists: Lists, p: P): Lists {
  if (whereIs(lists, p) === 'ranked') return { ...lists, ranked: { ...lists.ranked, [p.position]: without(lists.ranked[p.position], p.id) } };
  return {
    ...lists,
    ranked: { ...lists.ranked, [p.position]: [...(lists.ranked[p.position] ?? []), p.id] },
    watch: { ...lists.watch, [p.position]: without(lists.watch[p.position], p.id) },
  };
}
