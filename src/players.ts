// The player browser's filters and sort (CT-5), and each player's game in the round.
import type { Copy, Player } from './data/copy';

export type SortKey = 'price' | 'average' | 'lastScore';

export interface Filters {
  name: string;
  /** null = every position. */
  position: number | null;
  /** Empty = every club; two clubs = one game picked on the strip. */
  clubs: number[];
  minPrice: number | null;
  maxPrice: number | null;
  /** null = every status. */
  status: number | null;
  sort: SortKey;
  /** true = biggest first. */
  desc: boolean;
}

export const NO_FILTERS: Filters = { name: '', position: null, clubs: [], minPrice: null, maxPrice: null, status: null, sort: 'average', desc: true };

/** Lower case with no accents, so "joao" finds "João". */
export const fold = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

export function filterPlayers(players: readonly Player[], f: Filters): Player[] {
  const name = fold(f.name.trim());
  const out = players.filter(
    (p) =>
      (f.position === null || p.position === f.position) &&
      (f.clubs.length === 0 || f.clubs.includes(p.club)) &&
      (f.minPrice === null || p.price >= f.minPrice) &&
      (f.maxPrice === null || p.price <= f.maxPrice) &&
      (f.status === null || p.status === f.status) &&
      (name === '' || fold(p.name).includes(name)),
  );
  const dir = f.desc ? -1 : 1;
  return out.sort((a, b) => dir * (a[f.sort] - b[f.sort]) || a.name.localeCompare(b.name, 'pt-BR'));
}

export interface NextGame {
  opponent: number;
  home: boolean;
  /** The opponent's place in the league table, when Cartola gives it. */
  opponentPos: number | null;
  /** false = the game does not count for this Cartola round. */
  valid: boolean;
}

/** The club's game in the copy's round, or null when it has none. */
export function nextGame(copy: Pick<Copy, 'games'>, club: number): NextGame | null {
  const g = copy.games.find((x) => x.home === club || x.away === club);
  if (!g) return null;
  const home = g.home === club;
  return { opponent: home ? g.away : g.home, home, opponentPos: home ? g.awayPos : g.homePos, valid: g.valid };
}

const two = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
/** "5,02" */
export const num2 = (n: number) => two.format(n);
