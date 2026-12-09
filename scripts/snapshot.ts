// Writes our copy of Cartola's data to public/data/cartola.json, which the build publishes as a plain file.
//   npm run snapshot            asks Cartola (4 requests, plus 5 for the last rounds' scores, plus the rounds whose games
//                               were not all played in the live copy, for the league table); the deploy timer runs this every 3 hours.
//                               Twice a day, on the timer's runs only, it also asks The Odds API for the round's odds (CT-28): 1 credit a call
//                               Every 6 hours it also asks ESPN for each club's games in every competition (CT-17): about 41 requests
//   npm run snapshot:fixtures   builds the same file from fixtures/2026 (tests and local runs: no network)
// Every finished round of the season also gets its own small file, public/data/rodadas/<season>-<round>.json, with its
// games and every player's final score (CT-19 to CT-21). The last 5 rounds come from the scores asked above; older
// ones are kept from the live site's files, and a round the live site does not have yet is asked once (1 request).
// If Cartola does not answer, it keeps the copy the live site already has (SITE_URL), with its old time, so the page
// says the copy is old. With no copy to keep, it fails and nothing is deployed: the live site keeps its last copy.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { makeRoundFile, roundPath } from '../src/data/round-files.ts';
import type { RoundScores } from '../src/rounds.ts';
import { clubGamesDue, espnIds, fixtureClubGames, LAST_YEAR_BELOW, makeClubGames, nextUrl, seasonUrl, teamsUrl, yearInBrazil, type ClubGames, type RawEspnEvent, type RawEspnTeams } from '../src/data/club-games.ts';
import { matchOdds, oddsDue, oddsUrl, type Odds, type RawOddsEvent } from '../src/data/odds.ts';
import { makeCopy, COPY_PATH, FIXTURE_COPIED_AT, finishedFromCopy, recentRounds, roundsToAsk, type Copy, type RawCartola, type RawGame, type RawScores } from '../src/data/copy.ts';

const OUT = `public${COPY_PATH}`;
const API = 'https://api.cartola.globo.com';

/** What a run already has for the round files: the scores and the games it read, by round. */
interface Known { scores: Map<number, RawScores>; games: Map<number, RawGame[]> }
const saveRound = (f: RoundScores) => {
  mkdirSync('public/data/rodadas', { recursive: true });
  writeFileSync(`public${roundPath(f.season, f.round)}`, JSON.stringify(f));
};

const save = (copy: Copy) => {
  mkdirSync('public/data', { recursive: true });
  writeFileSync(OUT, JSON.stringify(copy));
  console.log(`snapshot: ${OUT} — ${copy.roundName} ${copy.season}, ${copy.players.length} players, copied ${copy.copiedAt}`);
};

function fromFixtures(): Copy {
  const read = (f: string) => JSON.parse(readFileSync(`fixtures/2026/${f}`, 'utf8'));
  const status = read('mercado_status.json');
  const scores = recentRounds(status).map((r) => read(`pontuados/${r}.json`) as RawScores);
  const season = roundsToAsk(status.rodada_atual, status.temporada, null).map((r) => read(`partidas/${r}.json`));
  const copy = makeCopy({ status, market: read('atletas_mercado.json'), games: read(`partidas/${status.rodada_atual}.json`), clubs: read('clubes.json'), scores, season }, FIXTURE_COPIED_AT);
  for (const r of copy.finishedRounds ?? []) saveRound(makeRoundFile(copy.season, r, read(`partidas/${r}.json`).partidas, read(`pontuados/${r}.json`)));
  console.log(`snapshot: ${copy.finishedRounds?.length ?? 0} round files`);
  const { byGame } = matchOdds(read('odds/odds.json') as RawOddsEvent[], copy.games, copy.clubs);
  return { ...copy, clubGames: fixtureClubGames(copy.clubs, read, FIXTURE_COPIED_AT), odds: { copiedAt: FIXTURE_COPIED_AT.toISOString(), byGame, remaining: null } };
}

/** A file the live site has (SITE_URL), or null. Our own plain files: free, and not Cartola. */
async function fromLiveSite<T>(path: string): Promise<T | null> {
  const site = process.env.SITE_URL;
  if (!site) return null;
  try {
    const r = await fetch(new URL(path, site), { signal: AbortSignal.timeout(30_000) });
    return r.ok ? ((await r.json()) as T) : null;
  } catch {
    return null;
  }
}

/** CT-19 to CT-21: a file for every finished round of the copy's season. `ask` is Cartola, or null when it is not answering. */
async function roundFiles(copy: Copy, known: Known, ask: ((path: string) => Promise<unknown>) | null) {
  let kept = 0, asked = 0, missing = 0;
  for (const r of copy.finishedRounds ?? []) {
    const scores = known.scores.get(r);
    const games = known.games.get(r);
    if (scores && games) { saveRound(makeRoundFile(copy.season, r, games, scores)); continue; }
    const live = await fromLiveSite<RoundScores>(roundPath(copy.season, r));
    if (live) { saveRound(live); kept++; continue; }
    if (!ask) { missing++; continue; }
    try {
      const [s, g] = await Promise.all([scores ?? ask(`/atletas/pontuados/${r}`), games ?? ask(`/partidas/${r}`).then((x) => (x as { partidas: RawGame[] }).partidas)]);
      saveRound(makeRoundFile(copy.season, r, g as RawGame[], s as RawScores));
      asked++;
    } catch (e) {
      missing++;
      console.error(`snapshot: no file for round ${r} (${(e as Error).message})`);
    }
  }
  console.log(`snapshot: round files: ${kept} kept from the live site, ${asked} asked from Cartola, ${missing} missing`);
}

/** The copy the live site has now (SITE_URL), or null. */
async function liveCopy(): Promise<Copy | null> {
  const site = process.env.SITE_URL;
  if (!site) return null;
  try {
    const r = await fetch(new URL(COPY_PATH, site), { signal: AbortSignal.timeout(30_000) });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return (await r.json()) as Copy;
  } catch (e) {
    console.error(`snapshot: no live copy (${(e as Error).message})`);
    return null;
  }
}

async function fromCartola(last: Copy | null, known: Known): Promise<{ copy: Copy; get: (path: string) => Promise<unknown> }> {
  // A plain browser User-Agent was enough in CT-1 (DATA.md); no key, no cookie.
  const get = async (path: string) => {
    const r = await fetch(API + path, { headers: { 'user-agent': 'Mozilla/5.0', accept: 'application/json' }, signal: AbortSignal.timeout(30_000) });
    if (!r.ok) throw new Error(`${path}: HTTP ${r.status}`);
    return r.json();
  };
  const [status, market, games, clubs] = await Promise.all([get('/mercado/status'), get('/atletas/mercado'), get('/partidas'), get('/clubes')]);
  // The last rounds' scores (CT-13). If one does not answer, the coach card says so; the rest of the copy still goes out.
  let scores: RawScores[] | undefined;
  try {
    scores = (await Promise.all(recentRounds(status).map((r) => get(`/atletas/pontuados/${r}`)))) as RawScores[];
    for (const s of scores) known.scores.set(s.rodada, s);
  } catch (e) {
    console.error(`snapshot: no recent scores (${(e as Error).message})`);
  }
  // CT-14: every round's games, for the league table. Rounds the live copy already has whole are not asked again.
  let season: { rodada: number; partidas: RawGame[] }[] | undefined;
  try {
    const ask = roundsToAsk(status.rodada_atual, status.temporada, last);
    const kept = last ? finishedFromCopy(last, (last.finishedRounds ?? []).filter((r) => !ask.includes(r) && r <= status.rodada_atual)) : [];
    const asked: { rodada: number; partidas: RawGame[] }[] = [];
    for (const r of ask) asked.push(await get(`/partidas/${r}`)); // one at a time: up to 38 on the first run, then 1 or 2
    season = [...kept, ...asked];
    for (const r of asked) known.games.set(r.rodada, r.partidas);
    console.log(`snapshot: ${ask.length} rounds asked for the table, ${kept.length} kept from the live copy`);
  } catch (e) {
    console.error(`snapshot: no league table (${(e as Error).message})`);
  }
  const copy = makeCopy({ status, market, games, clubs, scores, season } as RawCartola, new Date());
  return { copy: { ...copy, clubGames: await fromEspn(copy, last), odds: await fromOddsApi(copy, last) }, get };
}

/** CT-17: each club's games from ESPN, at most every 6 hours; between those runs the live copy's are kept. If ESPN does
 * not answer, the live copy's games are kept with their old time (the window then says they are old). */
async function fromEspn(copy: Copy, last: Copy | null): Promise<ClubGames | null> {
  const kept = last?.clubGames ?? null;
  if (!clubGamesDue(kept, Date.now())) {
    console.log(`snapshot: club games kept from the live copy (${kept?.copiedAt})`);
    return kept;
  }
  let requests = 0;
  const get = async (url: string) => {
    requests++;
    const r = await fetch(url, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(30_000) });
    if (!r.ok) throw new Error(`${url}: HTTP ${r.status}`);
    return r.json();
  };
  const at = new Date();
  let teams: RawEspnTeams | null = null;
  try {
    teams = (await get(teamsUrl)) as RawEspnTeams;
  } catch (e) {
    console.error(`snapshot: no ESPN team list, using the fixed list only (${(e as Error).message})`);
  }
  const ids = espnIds(copy.clubs, teams);
  const year = yearInBrazil(at);
  const feeds = new Map<number, RawEspnEvent[] | null>();
  for (const [club, espn] of ids) { // one club at a time: 2 or 3 requests each
    try {
      const events = async (url: string) => ((await get(url)) as { events?: RawEspnEvent[] }).events ?? [];
      const [season, next] = await Promise.all([events(seasonUrl(espn, year)), events(nextUrl(espn))]);
      const played = season.filter((e) => e.competitions[0]?.status?.type?.completed).length;
      const before = played < LAST_YEAR_BELOW ? await events(seasonUrl(espn, year - 1)) : [];
      feeds.set(club, [...before, ...season, ...next]);
    } catch (e) {
      console.error(`snapshot: no games for club ${club} (${(e as Error).message})`);
      feeds.set(club, null);
    }
  }
  console.log(`snapshot: ${requests} requests to ESPN for the club games`);
  if (![...feeds.values()].some(Boolean)) {
    console.error('snapshot: ESPN did not answer; keeping the live copy\'s club games');
    return kept;
  }
  return makeClubGames(ids, new Map(Object.values(copy.clubs).map((c) => [c.id, c.abbr])), feeds, at);
}

/** CT-28: the round's odds, at most twice a day (oddsDue); between those runs, and when the key is missing or The Odds
 * API does not answer, the live copy's odds are kept with their old time (the tab then says they may have changed). */
async function fromOddsApi(copy: Copy, last: Copy | null): Promise<Odds | null> {
  const kept = last?.odds ?? null;
  const now = new Date();
  if (!oddsDue(process.env.GITHUB_EVENT_NAME, now, kept)) {
    console.log(`snapshot: odds kept from the live copy (${kept?.copiedAt ?? 'none yet'})`);
    return kept;
  }
  const key = process.env.ODDS_API_KEY;
  if (!key) {
    console.log('snapshot: no ODDS_API_KEY (SETUP.md): no odds asked');
    return kept;
  }
  try {
    const r = await fetch(oddsUrl, { headers: { 'x-api-key': key, accept: 'application/json' }, signal: AbortSignal.timeout(30_000) });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const events = (await r.json()) as RawOddsEvent[];
    const left = r.headers.get('x-requests-remaining');
    const remaining = left === null || left === '' || !Number.isFinite(Number(left)) ? null : Math.round(Number(left));
    const { byGame, unmatched } = matchOdds(events, copy.games, copy.clubs);
    console.log(`snapshot: odds: ${events.length} games from The Odds API, ${Object.keys(byGame).length} matched to this round, cost ${r.headers.get('x-requests-last') ?? '?'} credit(s), ${remaining ?? '?'} left this month`);
    for (const u of unmatched) console.log(`snapshot: odds not matched to a game of this round: ${u}`);
    return { copiedAt: now.toISOString(), byGame, remaining };
  } catch (e) {
    console.error(`snapshot: The Odds API did not answer (${(e as Error).message}); keeping the live copy's odds`);
    return kept;
  }
}

if (process.argv.includes('--fixtures')) save(fromFixtures());
else {
  const last = await liveCopy();
  const known: Known = { scores: new Map(), games: new Map() };
  try {
    const { copy, get } = await fromCartola(last, known);
    save(copy);
    await roundFiles(copy, known, get);
  } catch (e) {
    console.error(`snapshot: Cartola did not answer (${(e as Error).message})`);
    if (!last) {
      console.error('snapshot: no live copy to keep either');
      process.exit(1);
    }
    console.log("snapshot: keeping the live site's last copy");
    save(last);
    await roundFiles(last, known, null);
  }
}
