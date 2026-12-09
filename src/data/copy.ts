// Our own copy of Cartola's data (CLAUDE.md, "Cartola's data"): the timer (scripts/snapshot.ts) reads Cartola's
// answers, keeps only the fields the site uses, and publishes the result as one plain file, /data/cartola.json.
// The browser only ever reads that file. Field meanings: DATA.md.

export const COPY_PATH = '/data/cartola.json';

/** The timer runs every 3 hours (.github/workflows/deploy.yml). Two missed runs plus slack = the copy is old. */
export const STALE_AFTER_MS = 7 * 60 * 60 * 1000;

/** The time the 2026 fixtures were saved (DATA.md): the copy built from them says this; tests set their clock against it. */
export const FIXTURE_COPIED_AT = new Date('2026-12-09T12:00:00Z');

/** `name`: Cartola's own (in 2026 it is the 3-letter code too, "FLA": its club data has no full name). */
export interface Club { id: number; name: string; abbr: string; crest: string }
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
interface RawClub { id: number; nome: string; abreviacao: string; nome_fantasia?: string; escudos?: Record<string, string> }
interface RawGame {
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
export interface RawCartola {
  status: RawStatus;
  market: { atletas: RawPlayer[]; posicoes: Record<string, { nome: string; abreviacao: string }>; status: Record<string, { nome: string }> };
  games: { rodada: number; partidas: RawGame[] };
  clubs: Record<string, RawClub>;
}

/** Cartola writes times as "2026-12-02 21:30:00" in Brasília time (UTC−3, no daylight saving since 2019). */
const brasilia = (s: string) => `${s.replace(' ', 'T')}-03:00`;
const num = (v: number | null | undefined) => (typeof v === 'number' ? v : null);

export function makeCopy(raw: RawCartola, copiedAt: Date): Copy {
  const playing = new Set(raw.games.partidas.flatMap((g) => [g.clube_casa_id, g.clube_visitante_id]));
  for (const p of raw.market.atletas) playing.add(p.clube_id);
  const clubs: Record<string, Club> = {};
  for (const c of Object.values(raw.clubs)) {
    if (!playing.has(c.id)) continue;
    clubs[c.id] = { id: c.id, name: c.nome_fantasia || c.nome, abbr: c.abreviacao, crest: c.escudos?.['60x60'] ?? '' };
  }
  const close = raw.status.fechamento?.timestamp;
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
    games: raw.games.partidas
      .map((g) => ({
        id: g.partida_id,
        home: g.clube_casa_id,
        away: g.clube_visitante_id,
        homePos: num(g.clube_casa_posicao),
        awayPos: num(g.clube_visitante_posicao),
        kickoff: brasilia(g.partida_data),
        stadium: g.local ?? '',
        valid: g.valida,
        homeScore: num(g.placar_oficial_mandante),
        awayScore: num(g.placar_oficial_visitante),
      }))
      .sort((a, b) => a.kickoff.localeCompare(b.kickoff)),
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
  };
}

/** Is the copy too old to trust? */
export const isStale = (copy: Pick<Copy, 'copiedAt'>, now: number) => now - Date.parse(copy.copiedAt) > STALE_AFTER_MS;
