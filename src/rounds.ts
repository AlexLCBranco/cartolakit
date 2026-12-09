// CT-18: every board belongs to a round. When the round's market closes, its board is frozen: rankings, notable
// players, trust marks, the team and the Pre notes stay as they were at the last change before the close, for ever.
// Every change carries its time and a change at or after the close is refused, so the stored board is always the
// state at the last change before the close, even for a browser that was shut at the close. When the next round
// opens, a new board starts as a copy of the last one (rankings, notables, team, trust marks), with empty notes.
// Live and Post notes stay writable on a frozen round: they are written during and after its games.
// Until sign-in (CT-22) the rounds live in the browser.
import type { Copy, Game } from './data/copy';
import { EMPTY_LISTS, LISTS_KEY, type Lists } from './lists';
import { NOTES_KEY } from './notes';
import { load, save } from './storage';
import { newTeam, TEAM_KEY, type Team } from './team';
import { TRUST_KEY, type TrustMap } from './trust';

export const ROUNDS_KEY = 'rounds:v1';

/** What the archive needs to draw a player without today's copy (a past season's player may be gone from it). */
export interface Person { name: string; club: number; position: number }
/** CT-19/CT-20: a finished round's final numbers, from our copy (/data/rodadas/<season>-<round>.json). */
export interface RoundScores {
  season: number;
  round: number;
  /** The round's games with their final scores. */
  games: Game[];
  /** Player id → his score in the round, as Cartola gives it, and whether he went on the field. */
  scores: Record<string, { points: number; played: boolean }>;
}

export interface RoundBoard {
  /** "2027-1": season and round. */
  key: string;
  season: number;
  round: number;
  /** The market's close for this round, ISO; null while Cartola gives none. */
  closeAt: string | null;
  /** True once the next round's board opened: nothing changes it again, whatever the close time said. */
  closed: boolean;
  /** When the last change was accepted. */
  changedAt: string | null;
  lists: Lists;
  trust: TrustMap;
  team: Team;
  /** Kept at the close: names, clubs and positions of everyone on the board, and the clubs' short names. */
  people?: Record<string, Person>;
  clubs?: Record<string, string>;
  /** Position id → its name ("Goleiro"). */
  positions?: Record<string, string>;
  /** Position id → Cartola's short name ("gol", "tec"): where each one stands on the pitch. */
  abbrs?: Record<string, string>;
  /** CT-21: the round's games, saved with the round (with final scores once the copy has them). */
  games?: Game[];
  /** CT-19/CT-20: the final scores, saved once read. */
  final?: RoundScores;
  /** CT-19: the owner's own summary of the round. */
  summary?: string;
  /** CT-20: players whose Post note is flagged as a mistake. */
  mistakes?: number[];
}

export interface Rounds {
  /** The board on the main screen. */
  current: string;
  boards: Record<string, RoundBoard>;
}

export const keyOf = (season: number, round: number) => `${season}-${round}`;
export const parseKey = (key: string) => {
  const [season, round] = key.split('-').map(Number);
  return { season: season ?? 0, round: round ?? 0 };
};
/** The notes of one round's cards (CT-9's store, one per round). */
export const notesKeyOf = (key: string) => `${NOTES_KEY}:${key}`;

/**
 * The round being planned. While the season is on, Cartola's current round. Once it is over (game_over), round 1 of
 * the next season: the last round's market has closed and there is nothing else to plan.
 */
export function planKey(copy: Pick<Copy, 'season' | 'round' | 'gameOver'>): string {
  return copy.gameOver ? keyOf(copy.season + 1, 1) : keyOf(copy.season, copy.round);
}

/** Frozen: the next round opened, or the market's close has passed. */
export const isFrozen = (b: Pick<RoundBoard, 'closed' | 'closeAt'>, now: number) => b.closed || (b.closeAt !== null && now >= Date.parse(b.closeAt));

function newBoard(key: string, from: Pick<RoundBoard, 'lists' | 'trust' | 'team'>, closeAt: string | null): RoundBoard {
  const { season, round } = parseKey(key);
  return { key, season, round, closeAt, closed: false, changedAt: null, lists: from.lists, trust: from.trust, team: from.team };
}

/** Everyone on a board, from the copy, for the archive. */
function peopleOf(b: RoundBoard, copy: Pick<Copy, 'players' | 'clubs' | 'positions'>): Pick<RoundBoard, 'people' | 'clubs' | 'positions' | 'abbrs'> {
  const ids = new Set([...Object.values(b.lists.ranked).flat(), ...Object.values(b.lists.watch).flat(), ...b.team.players]);
  const people: Record<string, Person> = { ...b.people };
  for (const p of copy.players) if (ids.has(p.id) && !people[p.id]) people[p.id] = { name: p.name, club: p.club, position: p.position };
  const clubs: Record<string, string> = { ...b.clubs };
  for (const c of Object.values(copy.clubs)) clubs[c.id] ??= c.abbr;
  const positions: Record<string, string> = { ...b.positions };
  const abbrs: Record<string, string> = { ...b.abbrs };
  for (const [id, p] of Object.entries(copy.positions)) {
    positions[id] ??= p.name;
    abbrs[id] ??= p.abbr;
  }
  return { people, clubs, positions, abbrs };
}

/**
 * Brings the saved rounds up to date with the copy. The round being planned gets its board (a copy of the last one
 * when it is new); every other board is closed. The close time follows Cartola until it has passed. The board of the
 * copy's own round keeps the round's games (CT-21), with their scores as they come in.
 */
export function openRounds(saved: Rounds | null, start: Pick<RoundBoard, 'lists' | 'trust' | 'team'>, copy: Copy, now: number): Rounds {
  const key = planKey(copy);
  const close = copy.gameOver ? null : copy.marketClose;
  const boards: Record<string, RoundBoard> = { ...saved?.boards };
  const last = saved ? boards[saved.current] : undefined;
  const mine = boards[key];
  if (!mine) boards[key] = newBoard(key, last ?? start, close);
  else if (!isFrozen(mine, now) && close !== mine.closeAt) boards[key] = { ...mine, closeAt: close };
  const copyKey = keyOf(copy.season, copy.round);
  for (const [k, b] of Object.entries(boards)) {
    let next = b;
    if (k !== key && !b.closed) next = { ...next, closed: true };
    if (k === copyKey) next = { ...next, games: copy.games };
    if (isFrozen(next, now)) next = { ...next, ...peopleOf(next, copy) };
    if (next !== b) boards[k] = next;
  }
  return { current: key, boards };
}

/** A change to the board on the main screen; refused (null) once it is frozen. */
export function changeBoard(rounds: Rounds, f: (b: RoundBoard) => RoundBoard, now: number): Rounds | null {
  const b = rounds.boards[rounds.current];
  if (!b || isFrozen(b, now)) return null;
  return { ...rounds, boards: { ...rounds.boards, [b.key]: { ...f(b), changedAt: new Date(now).toISOString() } } };
}

/** CT-19/CT-20: what may still be written on any round after its close: the summary, the mistakes, the final scores. */
export type AfterClose = Pick<RoundBoard, 'summary' | 'mistakes' | 'final'>;
export function changeAfterClose(rounds: Rounds, key: string, patch: Partial<AfterClose>): Rounds {
  const b = rounds.boards[key];
  return b ? { ...rounds, boards: { ...rounds.boards, [key]: { ...b, ...patch } } } : rounds;
}

/** The frozen rounds, newest first. */
export const pastRounds = (rounds: Rounds, now: number): RoundBoard[] =>
  Object.values(rounds.boards).filter((b) => isFrozen(b, now)).sort((a, b) => b.season - a.season || b.round - a.round);

/**
 * Reads the rounds from the browser. The first time, the board saved before CT-18 (lists, trust, team and the
 * card notes under their old keys) becomes the board of the round being planned, so nothing is lost.
 */
export function loadRounds(copy: Copy, now: number): Rounds {
  const saved = load<Rounds | null>(ROUNDS_KEY, null);
  const start = saved ? { lists: EMPTY_LISTS, trust: {}, team: newTeam(copy) } : legacyBoard(copy);
  const rounds = openRounds(saved, start, copy, now);
  if (!saved) moveLegacyNotes(rounds.current);
  save(ROUNDS_KEY, rounds);
  return rounds;
}

function legacyBoard(copy: Copy): Pick<RoundBoard, 'lists' | 'trust' | 'team'> {
  return { lists: load(LISTS_KEY, EMPTY_LISTS), trust: load<TrustMap>(TRUST_KEY, {}), team: load(TEAM_KEY, newTeam(copy)) };
}

function moveLegacyNotes(key: string) {
  try {
    const old = localStorage.getItem(NOTES_KEY);
    if (old !== null && localStorage.getItem(notesKeyOf(key)) === null) localStorage.setItem(notesKeyOf(key), old);
    for (const k of [NOTES_KEY, `ct:${LISTS_KEY}`, `ct:${TRUST_KEY}`, `ct:${TEAM_KEY}`]) localStorage.removeItem(k);
  } catch {
    // storage blocked: the page still works for this visit
  }
}

export const saveRounds = (rounds: Rounds) => save(ROUNDS_KEY, rounds);
