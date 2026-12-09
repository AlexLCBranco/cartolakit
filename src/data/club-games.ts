// CT-17: each club's games in every competition, for the team window. Cartola only knows the Brasileirão, so these
// come from ESPN's unofficial public JSON (DATA.md, "footykit's matches"), copied by our timer like Cartola's data:
// the browser never calls ESPN. Only the fields below are kept. Results are kept only as ESPN gives them.

/** ESPN's soccer feeds (no key). */
export const ESPN = 'https://site.api.espn.com/apis/site/v2/sports/soccer';

/** The club games change slowly (a result after each game, a date now and then): asked every 6 hours, not every run. */
export const CLUB_GAMES_EVERY_MS = 6 * 60 * 60 * 1000;
/** Older than this, the window says its data is old (two missed refreshes plus slack). */
export const CLUB_GAMES_STALE_MS = 15 * 60 * 60 * 1000;

/** How many games are kept per club on each side of the copy's time: the window shows 5 and 3, the rest is slack. */
const KEEP_BEFORE = 8;
const KEEP_AFTER = 6;

/**
 * Cartola club id → ESPN team id, read side by side from both feeds of 2026 (fixtures/2026/clubes.json and
 * fixtures/2026/espn/teams.json). A club not listed here (a promoted club) is matched by the 3-letter code ESPN gives.
 */
export const ESPN_TEAM: Record<number, string> = {
  262: '819', // FLA Flamengo
  263: '6086', // BOT Botafogo
  264: '874', // COR Corinthians
  265: '9967', // BAH Bahia
  266: '3445', // FLU Fluminense
  267: '3454', // VAS Vasco da Gama
  275: '2029', // PAL Palmeiras
  276: '2026', // SAO São Paulo
  277: '2674', // SAN Santos
  280: '6079', // RBB Red Bull Bragantino (ESPN: BRA)
  282: '7632', // CAM Atlético-MG
  283: '2022', // CRU Cruzeiro
  284: '6273', // GRE Grêmio
  285: '1936', // INT Internacional
  287: '3457', // VIT Vitória
  293: '3458', // CAP Athletico-PR
  294: '3456', // CFC Coritiba
  315: '9318', // CHA Chapecoense
  364: '4936', // REM Remo (ESPN: REMO)
  2305: '9169', // MIR Mirassol
};

/** Competition names as people in Brazil say them. Any other competition keeps the name ESPN gives. */
const COMP_NAMES: Record<string, string> = {
  'bra.1': 'Brasileirão',
  'bra.copa_do_brazil': 'Copa do Brasil',
  'bra.copa_do_nordeste': 'Copa do Nordeste',
  'bra.supercopa_do_brazil': 'Supercopa do Brasil',
  'bra.camp.carioca': 'Campeonato Carioca',
  'bra.camp.paulista': 'Campeonato Paulista',
  'bra.camp.mineiro': 'Campeonato Mineiro',
  'bra.camp.gaucho': 'Campeonato Gaúcho',
  'conmebol.libertadores': 'Libertadores',
  'conmebol.sudamericana': 'Sul-Americana',
  'conmebol.recopa': 'Recopa',
  'fifa.cwc': 'Mundial de Clubes',
  'fifa.intercontinental_cup': 'Copa Intercontinental',
  'club.friendly': 'Amistoso',
};

export interface ClubGame {
  /** ESPN's game id. */
  id: string;
  /** Kickoff, ISO UTC. */
  date: string;
  /** The competition, as people in Brazil name it. */
  comp: string;
  /** true for the Brasileirão. */
  league: boolean;
  /** The other club: its Cartola id when it is a Cartola club, and the name ESPN gives. */
  opponent: { club: number | null; name: string };
  home: boolean;
  /** Played on a ground that is neither club's. */
  neutral: boolean;
  /** true once ESPN says the game is over. */
  played: boolean;
  goalsFor: number | null;
  goalsAgainst: number | null;
}

export interface ClubGames {
  /** When our timer last got ESPN's answers. */
  copiedAt: string;
  /** Cartola club id → its games, oldest first. */
  byClub: Record<string, { name: string; games: ClubGame[] }>;
  /** Cartola clubs whose games could not be read. */
  missing: number[];
}

// ESPN's raw answers, only the fields we read.
export interface RawEspnCompetitor { homeAway: 'home' | 'away'; team: { id: string; abbreviation?: string; displayName?: string }; score?: { value?: number } | string }
export interface RawEspnEvent {
  id: string;
  date: string;
  league?: { slug?: string; name?: string };
  competitions: { date?: string; neutralSite?: boolean; status?: { type?: { name?: string; state?: string; completed?: boolean } }; competitors: RawEspnCompetitor[] }[];
}
export interface RawEspnTeams { sports: { leagues: { teams: { team: { id: string; abbreviation?: string; displayName?: string } }[] }[] }[] }

/** Cartola club id → ESPN team id, for the clubs of the copy. */
export function espnIds(clubs: Record<string, { id: number; abbr: string }>, teams: RawEspnTeams | null): Map<number, string> {
  const byAbbr = new Map((teams?.sports[0]?.leagues[0]?.teams ?? []).map(({ team }) => [team.abbreviation ?? '', team.id]));
  const out = new Map<number, string>();
  for (const c of Object.values(clubs)) {
    const id = ESPN_TEAM[c.id] ?? byAbbr.get(c.abbr);
    if (id) out.set(c.id, id);
  }
  return out;
}

const scoreOf = (c: RawEspnCompetitor) => {
  const v = typeof c.score === 'string' ? (c.score === '' ? NaN : Number(c.score)) : c.score?.value;
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
};

/** Postponed and cancelled games are left out: ESPN lists the new date as a new game. */
const OFF = new Set(['STATUS_POSTPONED', 'STATUS_CANCELED', 'STATUS_ABANDONED', 'STATUS_SUSPENDED']);

/** One club's games from its ESPN feeds (several answers may repeat a game), oldest first. */
export function clubGames(espnId: string, events: readonly RawEspnEvent[], cartolaOf: ReadonlyMap<string, number>): ClubGame[] {
  const seen = new Map<string, ClubGame>();
  for (const e of events) {
    const c = e.competitions[0];
    if (!c || seen.has(e.id)) continue;
    const t = c.status?.type;
    if (OFF.has(t?.name ?? '')) continue;
    const me = c.competitors.find((x) => x.team.id === espnId);
    const other = c.competitors.find((x) => x.team.id !== espnId);
    if (!me || !other) continue;
    const played = t?.completed === true || t?.state === 'post';
    const slug = e.league?.slug ?? '';
    const gf = played ? scoreOf(me) : null;
    const ga = played ? scoreOf(other) : null;
    seen.set(e.id, {
      id: e.id,
      date: new Date(c.date ?? e.date).toISOString(),
      comp: COMP_NAMES[slug] ?? e.league?.name ?? 'Outro campeonato',
      league: slug === 'bra.1',
      opponent: { club: cartolaOf.get(other.team.id) ?? null, name: other.team.displayName ?? other.team.abbreviation ?? '?' },
      home: me.homeAway === 'home',
      neutral: c.neutralSite === true,
      played,
      // A result only when ESPN gives both numbers.
      goalsFor: gf !== null && ga !== null ? gf : null,
      goalsAgainst: gf !== null && ga !== null ? ga : null,
    });
  }
  return [...seen.values()].sort((a, b) => a.date.localeCompare(b.date));
}

/** Only the games around the copy's time: the last few before it and the next few after. */
export function keepAround(games: readonly ClubGame[], at: number): ClubGame[] {
  const before = games.filter((g) => Date.parse(g.date) <= at);
  const after = games.filter((g) => Date.parse(g.date) > at);
  return [...before.slice(-KEEP_BEFORE), ...after.slice(0, KEEP_AFTER)];
}

// One club's ESPN requests. ESPN's plain schedule moves to next year as soon as a club has a game set for it, so the
// year is always asked for by name (DATA.md, CT-17); `fixture=true` gives the games to come.
export const seasonUrl = (espnId: string, year: number) => `${ESPN}/all/teams/${espnId}/schedule?season=${year}`;
export const nextUrl = (espnId: string) => `${ESPN}/all/teams/${espnId}/schedule?fixture=true`;
export const teamsUrl = `${ESPN}/bra.1/teams`;
/** Fewer played games than this in the year so far: last year's are asked too (early January). */
export const LAST_YEAR_BELOW = 5;

/** Brasília's year at this time (the season's year in ESPN's feeds). */
export const yearInBrazil = (at: Date) => Number(new Intl.DateTimeFormat('en', { timeZone: 'America/Sao_Paulo', year: 'numeric' }).format(at));

/** Should the timer ask ESPN again, or keep the games the live copy has? */
export const clubGamesDue = (last: Pick<ClubGames, 'copiedAt' | 'missing'> | null | undefined, now: number) =>
  !last || last.missing.length > 0 || now - Date.parse(last.copiedAt) >= CLUB_GAMES_EVERY_MS;

export const clubGamesStale = (cg: Pick<ClubGames, 'copiedAt'>, now: number) => now - Date.parse(cg.copiedAt) > CLUB_GAMES_STALE_MS;

/**
 * Builds the copy from ESPN's answers. `feeds`: per Cartola club, the events of its schedule answers, or null when they
 * could not be read.
 */
export function makeClubGames(ids: ReadonlyMap<number, string>, names: ReadonlyMap<number, string>, feeds: ReadonlyMap<number, RawEspnEvent[] | null>, copiedAt: Date): ClubGames {
  const cartolaOf = new Map([...ids].map(([club, espn]) => [espn, club]));
  const byClub: ClubGames['byClub'] = {};
  const missing: number[] = [];
  for (const [club, espnId] of ids) {
    const events = feeds.get(club);
    if (!events) {
      missing.push(club);
      continue;
    }
    const name = events.flatMap((e) => e.competitions[0]?.competitors ?? []).find((x) => x.team.id === espnId)?.team.displayName ?? names.get(club) ?? '?';
    byClub[club] = { name, games: keepAround(clubGames(espnId, events, cartolaOf), copiedAt.getTime()) };
  }
  return { copiedAt: copiedAt.toISOString(), byClub, missing: missing.sort((a, b) => a - b) };
}

/** The copy built from the saved ESPN answers in fixtures/2026/espn (tests and local runs). `read` reads one file there. */
export function fixtureClubGames(clubs: Record<string, { id: number; abbr: string }>, read: (file: string) => unknown, copiedAt: Date): ClubGames {
  const ids = espnIds(clubs, read('espn/teams.json') as RawEspnTeams);
  const feeds = new Map<number, RawEspnEvent[] | null>();
  for (const [club, espn] of ids) {
    const events = (f: string) => (read(`espn/schedule/${espn}-${f}.json`) as { events?: RawEspnEvent[] }).events ?? [];
    feeds.set(club, [...events('2026'), ...events('next')]);
  }
  const names = new Map(Object.values(clubs).map((c) => [c.id, c.abbr]));
  return makeClubGames(ids, names, feeds, copiedAt);
}
