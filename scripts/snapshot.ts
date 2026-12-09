// Writes our copy of Cartola's data to public/data/cartola.json, which the build publishes as a plain file.
//   npm run snapshot            asks Cartola (4 requests, plus 5 for the last rounds' scores); the deploy timer runs this every 3 hours
//   npm run snapshot:fixtures   builds the same file from fixtures/2026 (tests and local runs: no network)
// If Cartola does not answer, it keeps the copy the live site already has (SITE_URL), with its old time, so the page
// says the copy is old. With no copy to keep, it fails and nothing is deployed: the live site keeps its last copy.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { makeCopy, COPY_PATH, FIXTURE_COPIED_AT, recentRounds, type Copy, type RawCartola, type RawScores } from '../src/data/copy.ts';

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
  return makeCopy({ status, market: read('atletas_mercado.json'), games: read(`partidas/${status.rodada_atual}.json`), clubs: read('clubes.json'), scores }, FIXTURE_COPIED_AT);
}

async function fromCartola(): Promise<Copy> {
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
  return makeCopy({ status, market, games, clubs, scores } as RawCartola, new Date());
}

if (process.argv.includes('--fixtures')) save(fromFixtures());
else {
  try {
    save(await fromCartola());
  } catch (e) {
    console.error(`snapshot: Cartola did not answer (${(e as Error).message})`);
    const site = process.env.SITE_URL;
    if (!site) process.exit(1);
    const r = await fetch(new URL(COPY_PATH, site), { signal: AbortSignal.timeout(30_000) });
    if (!r.ok) {
      console.error(`snapshot: no live copy to keep either (HTTP ${r.status})`);
      process.exit(1);
    }
    console.log('snapshot: keeping the live site\'s last copy');
    save((await r.json()) as Copy);
  }
}
