// Writes our copy of Cartola's data to public/data/cartola.json, which the build publishes as a plain file.
//   npm run snapshot            asks Cartola (4 requests, plus 5 for the last rounds' scores, plus the rounds whose games
//                               were not all played in the live copy, for the league table); the deploy timer runs this every 3 hours
//   npm run snapshot:fixtures   builds the same file from fixtures/2026 (tests and local runs: no network)
// If Cartola does not answer, it keeps the copy the live site already has (SITE_URL), with its old time, so the page
// says the copy is old. With no copy to keep, it fails and nothing is deployed: the live site keeps its last copy.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { makeCopy, COPY_PATH, FIXTURE_COPIED_AT, finishedFromCopy, recentRounds, roundsToAsk, type Copy, type RawCartola, type RawGame, type RawScores } from '../src/data/copy.ts';

const OUT = `public${COPY_PATH}`;
const API = 'https://api.cartola.globo.com';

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
  return makeCopy({ status, market: read('atletas_mercado.json'), games: read(`partidas/${status.rodada_atual}.json`), clubs: read('clubes.json'), scores, season }, FIXTURE_COPIED_AT);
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

async function fromCartola(last: Copy | null): Promise<Copy> {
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
    console.log(`snapshot: ${ask.length} rounds asked for the table, ${kept.length} kept from the live copy`);
  } catch (e) {
    console.error(`snapshot: no league table (${(e as Error).message})`);
  }
  return makeCopy({ status, market, games, clubs, scores, season } as RawCartola, new Date());
}

if (process.argv.includes('--fixtures')) save(fromFixtures());
else {
  const last = await liveCopy();
  try {
    save(await fromCartola(last));
  } catch (e) {
    console.error(`snapshot: Cartola did not answer (${(e as Error).message})`);
    if (!last) {
      console.error('snapshot: no live copy to keep either');
      process.exit(1);
    }
    console.log("snapshot: keeping the live site's last copy");
    save(last);
  }
}
