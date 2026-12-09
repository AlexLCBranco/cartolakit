// Our own copy of Cartola's data (CLAUDE.md, "Cartola's data"): the timer (scripts/snapshot.ts) reads Cartola's
// answers, keeps only the fields the site uses, and publishes the result as one plain file, /data/cartola.json.
// The browser only ever reads that file. Field meanings: DATA.md.

import type { ClubGames } from './club-games';
import type { Odds } from './odds';

export const COPY_PATH = '/data/cartola.json';

/** The timer runs every 3 hours (.github/workflows/deploy.yml). Two missed runs plus slack = the copy is old. */
export const STALE_AFTER_MS = 7 * 60 * 60 * 1000;

/** The time the 2026 fixtures were saved (DATA.md): the copy built from them says this; tests set their clock against it. */
export const FIXTURE_COPIED_AT = new Date('2026-12-09T12:00:00Z');

/** `name`: Cartola's own (in 2026 it is the 3-letter code too, "FLA": its club data has no full name). */
export interface Club {
  id: number; name: string; abbr: string; crest: string;
  /** Cartola's slug ("atletico-mg") and nickname ("Galo"): CT-28 matches the odds' club names with them. */
  slug?: string; nickname?: string;
}
export interface Game {
  id: number;
  home: number;
  away: number;
  homePos: number | null;
  awayPos: number | null;
  /** Kickoff, ISO with Brazil's offset (Cartola gives Brasília time). */
  kickoff: string;
  stadium: string;
  /** false = the game does not count for this Cartola round. */
  valid: boolean;
  homeScore: number | null;
  awayScore: number | null;
}
export interface Player {
  id: number;
  name: string;
  club: number;
  position: number;
  status: number;
  price: number;
  average: number;
  games: number;
  lastScore: number;
}
/** CT-13: how the club's players scored lately, for the coach card. */
export interface ClubRecent {
  /** The finished rounds counted, oldest first. */
  rounds: number[];
  /** Club id → the average score of its players who went on the field (coaches left out), and how many scores that is. */
  byClub: Record<string, { average: number; scores: number }>;
}

/** The owner's answer on CT-13 (2026-12-09): "recent" means the last 5 rounds. */
export const RECENT_ROUNDS = 5;

/** The last finished rounds: the current one counts only once the season is over (its scores are final then). */
export function recentRounds(status: { rodada_atual: number; game_over: boolean }, count = RECENT_ROUNDS): number[] {
  const last = status.game_over ? status.rodada_atual : status.rodada_atual - 1;
  const out: number[] = [];
  for (let r = Math.max(1, last - count + 1); r <= last; r++) out.push(r);
  return out;
}

/** CT-14: one league game already played this season, with its final score. The table is computed from these. */
export interface Result { round: number; home: number; away: number; homeScore: number; awayScore: number }

export interface Copy {
  /** When our timer last got an answer from Cartola. */
  copiedAt: string;
  season: number;
  round: number;
  roundName: string;
  gameOver: boolean;
  /** The market's close for the current round, ISO; null when Cartola gives none. */
  marketClose: string | null;
  /** Cartola's own default formation (`esquema_default_id`, an id of the rules file's formations); null when it gives none. */
  defaultFormation: number | null;
  positions: Record<string, { name: string; abbr: string }>;
  statuses: Record<string, string>;
  clubs: Record<string, Club>;
  games: Game[];
  players: Player[];
  /** null when Cartola's scores could not be read (an old copy may not have it at all). */
  clubRecent?: ClubRecent | null;
  /** CT-14: every league game played so far, rounds 1 to now (null or missing when Cartola's past rounds could not be read). */
  results?: Result[] | null;
  /** CT-14: the rounds whose every game had its score when copied: the timer does not ask Cartola for them again. */
  finishedRounds?: number[];
  /** CT-17: every club's games in every competition, from ESPN (null or missing when ESPN could not be read). */
  clubGames?: ClubGames | null;
  /** CT-28: the odds of the round's games, from The Odds API (null or missing when it was never read). */
  odds?: Odds | null;
}

// Cartola's raw answers, only the fields we read.
interface RawStatus {
  temporada: number;
  rodada_atual: number;
  nome_rodada?: string;
  game_over: boolean;
  fechamento?: { timestamp?: number };
  esquema_default_id?: number;
}
interface RawClub { id: number; nome: string; abreviacao: string; nome_fantasia?: string; slug?: string; apelido?: string; escudos?: Record<string, string> }
export interface RawGame {
  partida_id: number;
  clube_casa_id: number;
  clube_visitante_id: number;
  clube_casa_posicao?: number | null;
  clube_visitante_posicao?: number | null;
  partida_data: string;
  local?: string;
  valida: boolean;
  placar_oficial_mandante?: number | null;
  placar_oficial_visitante?: number | null;
}
interface RawPlayer {
  atleta_id: number;
  apelido: string;
  clube_id: number;
  posicao_id: number;
  status_id: number;
  preco_num: number;
  media_num: number;
  jogos_num: number;
  pontos_num: number;
}
/** `/atletas/pontuados/<round>` (DATA.md, question 7). */
export interface RawScores {
  rodada: number;
  atletas: Record<string, { pontuacao: number; posicao_id: number; clube_id: number; entrou_em_campo?: boolean }>;
}
export interface RawCartola {
  status: RawStatus;
  market: { atletas: RawPlayer[]; posicoes: Record<string, { nome: string; abreviacao: string }>; status: Record<string, { nome: string }> };
  games: { rodada: number; partidas: RawGame[] };
  clubs: Record<string, RawClub>;
  /** The scores of the last finished rounds (recentRounds); missing when Cartola did not give them. */
  scores?: RawScores[];
  /** CT-14: the games of every round so far (`/partidas/<round>`), for the league table. */
  season?: { rodada: number; partidas: RawGame[] }[];
}

const played = (g: RawGame) => typeof g.placar_oficial_mandante === 'number' && typeof g.placar_oficial_visitante === 'number';

/** CT-14: the games with a final score, round by round. A game that does not count for Cartola still counts in the table (DATA.md, 4). */
export function seasonResults(season: readonly { rodada: number; partidas: RawGame[] }[]): { results: Result[]; finishedRounds: number[] } {
  const results: Result[] = [];
  const finishedRounds: number[] = [];
  for (const r of [...season].sort((a, b) => a.rodada - b.rodada)) {
    for (const g of r.partidas) {
      if (played(g)) results.push({ round: r.rodada, home: g.clube_casa_id, away: g.clube_visitante_id, homeScore: g.placar_oficial_mandante as number, awayScore: g.placar_oficial_visitante as number });
    }
    if (r.partidas.length > 0 && r.partidas.every(played)) finishedRounds.push(r.rodada);
  }
  return { results, finishedRounds };
}

/** CT-14: the rounds to ask Cartola for, from 1 to the current one, leaving out those the last copy already has whole. */
export function roundsToAsk(current: number, season: number, last: Pick<Copy, 'season' | 'finishedRounds' | 'results'> | null): number[] {
  const known = last && last.season === season && last.results ? new Set(last.finishedRounds ?? []) : new Set<number>();
  const out: number[] = [];
  for (let r = 1; r <= current; r++) if (!known.has(r)) out.push(r);
  return out;
}

/** Turns the last copy's results for its finished rounds back into Cartola's shape, so they join the rounds just asked. */
export function finishedFromCopy(last: Pick<Copy, 'finishedRounds' | 'results'>, rounds: readonly number[]): { rodada: number; partidas: RawGame[] }[] {
  return rounds.map((rodada) => ({
    rodada,
    partidas: (last.results ?? []).filter((x) => x.round === rodada).map((x, i) => ({
      partida_id: i, clube_casa_id: x.home, clube_visitante_id: x.away, partida_data: '', valida: true,
      placar_oficial_mandante: x.homeScore, placar_oficial_visitante: x.awayScore,
    })),
  }));
}

/** Per club, the average score of its players who went on the field in these rounds. The coach is not a player. */
export function clubRecent(scores: readonly RawScores[], coachPosition: number | null): ClubRecent {
  const sum: Record<string, { total: number; scores: number }> = {};
  for (const round of scores) {
    for (const a of Object.values(round.atletas)) {
      if (a.posicao_id === coachPosition || a.entrou_em_campo === false) continue;
      const c = (sum[a.clube_id] ??= { total: 0, scores: 0 });
      c.total += a.pontuacao;
      c.scores += 1;
    }
  }
  const byClub = Object.fromEntries(Object.entries(sum).map(([id, c]) => [id, { average: Math.round((c.total / c.scores) * 100) / 100, scores: c.scores }]));
  return { rounds: scores.map((s) => s.rodada).sort((a, b) => a - b), byClub };
}

/** Cartola writes times as "2026-12-02 21:30:00" in Brasília time (UTC−3, no daylight saving since 2019). */
const brasilia = (s: string) => `${s.replace(' ', 'T')}-03:00`;
const num = (v: number | null | undefined) => (typeof v === 'number' ? v : null);

/** Cartola's games, as the site keeps them, in kickoff order. */
export const toGames = (games: readonly RawGame[]): Game[] =>
  games
    .map((g) => ({
      id: g.partida_id,
      home: g.clube_casa_id,
      away: g.clube_visitante_id,
      homePos: num(g.clube_casa_posicao),
      awayPos: num(g.clube_visitante_posicao),
      kickoff: g.partida_data ? brasilia(g.partida_data) : '',
      stadium: g.local ?? '',
      valid: g.valida,
      homeScore: num(g.placar_oficial_mandante),
      awayScore: num(g.placar_oficial_visitante),
    }))
    .sort((a, b) => a.kickoff.localeCompare(b.kickoff));

export function makeCopy(raw: RawCartola, copiedAt: Date): Copy {
  const playing = new Set(raw.games.partidas.flatMap((g) => [g.clube_casa_id, g.clube_visitante_id]));
  for (const p of raw.market.atletas) playing.add(p.clube_id);
  const clubs: Record<string, Club> = {};
  for (const c of Object.values(raw.clubs)) {
    if (!playing.has(c.id)) continue;
    clubs[c.id] = { id: c.id, name: c.nome_fantasia || c.nome, abbr: c.abreviacao, crest: c.escudos?.['60x60'] ?? '', slug: c.slug ?? '', nickname: c.apelido ?? '' };
  }
  const close = raw.status.fechamento?.timestamp;
  const coach = Object.entries(raw.market.posicoes).find(([, p]) => p.abreviacao === 'tec')?.[0];
  return {
    copiedAt: copiedAt.toISOString(),
    season: raw.status.temporada,
    round: raw.games.rodada,
    roundName: raw.status.nome_rodada ?? `Rodada ${raw.games.rodada}`,
    gameOver: raw.status.game_over,
    marketClose: typeof close === 'number' ? new Date(close * 1000).toISOString() : null,
    defaultFormation: num(raw.status.esquema_default_id),
    positions: Object.fromEntries(Object.entries(raw.market.posicoes).map(([id, p]) => [id, { name: p.nome, abbr: p.abreviacao }])),
    statuses: Object.fromEntries(Object.entries(raw.market.status).map(([id, s]) => [id, s.nome])),
    clubs,
    games: toGames(raw.games.partidas),
    players: raw.market.atletas.map((p) => ({
      id: p.atleta_id,
      name: p.apelido,
      club: p.clube_id,
      position: p.posicao_id,
      status: p.status_id,
      price: p.preco_num,
      average: p.media_num,
      games: p.jogos_num,
      lastScore: p.pontos_num,
    })),
    clubRecent: raw.scores && raw.scores.length > 0 ? clubRecent(raw.scores, coach === undefined ? null : Number(coach)) : null,
    ...(raw.season ? seasonResults(raw.season) : { results: null }),
  };
}

/** Is the copy too old to trust? */
export const isStale = (copy: Pick<Copy, 'copiedAt'>, now: number) => now - Date.parse(copy.copiedAt) > STALE_AFTER_MS;
