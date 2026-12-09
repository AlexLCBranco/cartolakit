// CT-28: the odds of the round's games, from The Odds API (owner's answer, 2026-12-09: its free plan; its terms allow
// showing and storing the odds on a public site, commercial use included). Only our timer asks it
// (scripts/snapshot.ts), never the browser; the key is the repository secret ODDS_API_KEY (SETUP.md).
//
// Cost (The Odds API v4 guide, read 2026-12-09): one /odds call with one market (h2h) and one region costs 1 credit,
// and a call that returns no games costs nothing. The free plan has 500 credits a month. We ask at most twice a day,
// on the timer's runs only (never on a push or a manual run): at most 62 credits in a 31-day month.

import type { Club, Game } from './copy';

export const ODDS_SPORT = 'soccer_brazil_campeonato';
/** One region = 1 credit a call. The guide does not say which regions list Brazil's games: if this one lists none,
 * the call is free and the timer says "0 games" (then try `uk`, also 1 credit). */
export const ODDS_REGION = 'eu';
export const oddsUrl = `https://api.the-odds-api.com/v4/sports/${ODDS_SPORT}/odds?regions=${ODDS_REGION}&markets=h2h&oddsFormat=decimal&dateFormat=iso`;

/** The timer runs at minute 17 of every third hour, UTC (deploy.yml). The odds are asked on the runs that fall in these
 * windows: one run each (9:17 and 21:17 UTC, 6:17 and 18:17 in Brasília). Each window is 3 hours, so a late run still counts. */
export const ODDS_WINDOWS_UTC: readonly [number, number][] = [[9, 12], [21, 24]];
/** And never twice within this time, even when a very late run lands in the next window. */
export const ODDS_MIN_GAP_MS = 6 * 60 * 60 * 1000;
/** Credits kept aside: below this, the timer stops asking until the month's credits come back. */
export const ODDS_RESERVE = 50;
/** Older than this, the tab says the odds may have changed. */
export const ODDS_STALE_MS = 30 * 60 * 60 * 1000;

/** The Odds API's answer, only the fields we read. */
export interface RawOddsEvent {
  id: string;
  commence_time: string;
  home_team: string;
  away_team: string;
  bookmakers: { key: string; title: string; markets: { key: string; outcomes: { name: string; price: number }[] }[] }[];
}

/** One game's odds: the average of the bookmakers' decimal prices (home win, draw, away win). */
export interface GameOdds { home: number; draw: number; away: number; books: number }
export interface Odds {
  /** When the timer last got an answer from The Odds API. */
  copiedAt: string;
  /** Cartola game id → its odds. */
  byGame: Record<string, GameOdds>;
  /** Credits left this month, from the answer's x-requests-remaining header (null when it gave none). */
  remaining: number | null;
}

/** May this run of the timer ask for odds? `event` is GitHub's event name: only the timer's runs ask. */
export function oddsDue(event: string | undefined, now: Date, last: Pick<Odds, 'copiedAt' | 'remaining'> | null | undefined): boolean {
  if (event !== 'schedule') return false;
  const h = now.getUTCHours();
  if (!ODDS_WINDOWS_UTC.some(([from, to]) => h >= from && h < to)) return false;
  if (last && now.getTime() - Date.parse(last.copiedAt) < ODDS_MIN_GAP_MS) return false;
  if (last && last.remaining !== null && last.remaining < ODDS_RESERVE) return false;
  return true;
}

export const oddsStale = (odds: Pick<Odds, 'copiedAt'>, now: number) => now - Date.parse(odds.copiedAt) > ODDS_STALE_MS;

const words = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().split(/[^a-z]+/).filter((w) => w.length >= 2);

/** Two words are the same if equal, or (both 5 letters or more) one letter apart: "athletico" and "atletico". */
function sameWord(a: string, b: string): boolean {
  if (a === b) return true;
  if (a.length < 5 || b.length < 5 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0, edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++edits > 1) return false;
    if (a.length > b.length) i++;
    else if (b.length > a.length) j++;
    else { i++; j++; }
  }
  return edits + (a.length - i) + (b.length - j) <= 1;
}

/** How many of the odds name's words are in the club's names (Cartola's slug, short name and nickname). */
export function nameScore(oddsName: string, club: Pick<Club, 'name' | 'abbr'> & { slug?: string; nickname?: string }): number {
  const clubWords = [club.slug ?? '', club.name, club.abbr, club.nickname ?? ''].flatMap(words);
  return words(oddsName).filter((w) => clubWords.some((c) => sameWord(w, c))).length;
}

/** Kickoffs farther apart than this are not the same game. */
const SAME_GAME_MS = 3 * 60 * 60 * 1000;

/** The average of every bookmaker's h2h prices for one game, or null when no bookmaker has all three. */
function average(e: RawOddsEvent): GameOdds | null {
  let home = 0, draw = 0, away = 0, books = 0;
  for (const b of e.bookmakers) {
    const out = b.markets.find((m) => m.key === 'h2h')?.outcomes ?? [];
    const price = (name: string) => out.find((o) => o.name === name)?.price;
    const [h, d, a] = [price(e.home_team), price('Draw'), price(e.away_team)];
    if (!h || !d || !a) continue;
    home += h; draw += d; away += a; books++;
  }
  if (books === 0) return null;
  const r = (x: number) => Math.round((x / books) * 100) / 100;
  return { home: r(home), draw: r(draw), away: r(away), books };
}

/** Each of the round's games gets the odds of the game with the same kickoff (within 3 hours) whose two names fit its
 * two clubs best. A game with no clear fit gets nothing: no odds is better than another game's odds. */
export function matchOdds(events: readonly RawOddsEvent[], games: readonly Pick<Game, 'id' | 'home' | 'away' | 'kickoff'>[], clubs: Record<string, Pick<Club, 'name' | 'abbr'> & { slug?: string; nickname?: string }>): { byGame: Record<string, GameOdds>; unmatched: string[] } {
  const byGame: Record<string, GameOdds> = {};
  const unmatched: string[] = [];
  for (const e of events) {
    const t = Date.parse(e.commence_time);
    const fits = games
      .filter((g) => g.kickoff && Math.abs(Date.parse(g.kickoff) - t) <= SAME_GAME_MS)
      .map((g) => {
        const h = clubs[g.home] ? nameScore(e.home_team, clubs[g.home]!) : 0;
        const a = clubs[g.away] ? nameScore(e.away_team, clubs[g.away]!) : 0;
        return { g, score: h > 0 && a > 0 ? h + a : 0 };
      })
      .filter((f) => f.score > 0)
      .sort((x, y) => y.score - x.score);
    const best = fits[0];
    const odds = average(e);
    if (!best || (fits[1] && fits[1].score === best.score) || !odds) {
      unmatched.push(`${e.home_team} x ${e.away_team} (${e.commence_time})`);
      continue;
    }
    byGame[best.g.id] = odds;
  }
  return { byGame, unmatched };
}

/** Odds in Brazil's way: "1,85". */
export const oddsText = (n: number) => n.toFixed(2).replace('.', ',');

/** The decimal odds of the coach's club winning its game this round, or null. */
export function winOdds(odds: Odds | null | undefined, games: readonly Pick<Game, 'id' | 'home' | 'away'>[], club: number): number | null {
  const g = games.find((x) => x.home === club || x.away === club);
  const o = g && odds?.byGame[g.id];
  if (!g || !o) return null;
  return g.home === club ? o.home : o.away;
}
