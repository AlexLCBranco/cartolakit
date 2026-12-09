// CT-17: a club's last and next games, and its days of rest around this round's game. Plain facts from the copy of
// ESPN's games (src/data/club-games.ts), no prediction.
import type { ClubGame } from './data/club-games';
import type { Game } from './data/copy';

export const LAST_GAMES = 5;
export const NEXT_GAMES = 3;

/** Two games less than this far from this round's kickoff are the same game (ESPN and Cartola may differ by minutes). */
const SAME_GAME_MS = 12 * 60 * 60 * 1000;

/** The last games played before now (newest first) and the next ones to come (soonest first). */
export function lastAndNext(games: readonly ClubGame[], now: number): { last: ClubGame[]; next: ClubGame[] } {
  const last = games.filter((g) => Date.parse(g.date) <= now).slice(-LAST_GAMES).reverse();
  const next = games.filter((g) => Date.parse(g.date) > now).slice(0, NEXT_GAMES);
  return { last, next };
}

const dayKey = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' });
/** Calendar days between two times, counted on Brasília's calendar (a Sunday game and a Wednesday game: 3 days). */
export function daysBetween(a: string, b: string): number {
  const day = (iso: string) => Date.parse(`${dayKey.format(Date.parse(iso))}T00:00:00Z`);
  return Math.round((day(b) - day(a)) / 86_400_000);
}

export interface Rest {
  /** The club's game before this round's game, and the days between them; null when the copy has none. */
  before: { game: ClubGame; days: number } | null;
  /** The club's game after this round's game, and the days between them; null when none is set yet. */
  after: { game: ClubGame; days: number } | null;
}

/** The days of rest around this round's game (its kickoff, from Cartola). */
export function restAround(games: readonly ClubGame[], kickoff: string): Rest {
  const k = Date.parse(kickoff);
  const prev = games.filter((g) => Date.parse(g.date) <= k - SAME_GAME_MS).at(-1);
  const next = games.find((g) => Date.parse(g.date) >= k + SAME_GAME_MS);
  return {
    before: prev ? { game: prev, days: daysBetween(prev.date, kickoff) } : null,
    after: next ? { game: next, days: daysBetween(kickoff, next.date) } : null,
  };
}

/** This round's game of a club, from Cartola's fixtures. */
export const roundGameOf = (games: readonly Game[], club: number) => games.find((g) => g.home === club || g.away === club) ?? null;

export const daysText = (n: number) => (n === 1 ? '1 dia' : `${n} dias`);

/** V / E / D for a played game with its score; null otherwise. */
export function resultOf(g: Pick<ClubGame, 'goalsFor' | 'goalsAgainst'>): 'V' | 'E' | 'D' | null {
  if (g.goalsFor === null || g.goalsAgainst === null) return null;
  return g.goalsFor > g.goalsAgainst ? 'V' : g.goalsFor < g.goalsAgainst ? 'D' : 'E';
}
