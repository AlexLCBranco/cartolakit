// CT-19 to CT-21: one small file per finished round, /data/rodadas/<season>-<round>.json, with the round's games and
// every player's final score. Our timer writes it (scripts/snapshot.ts); a browser reads a round's file once, after
// that round's close, and keeps it with the frozen round, so the archive then works with the network off.
// The scores are Cartola's own (`/atletas/pontuados/<round>`, DATA.md question 7): shown, never computed by us.
import type { RoundScores } from '../rounds';
import { toGames, type RawGame, type RawScores } from './copy';

export const roundPath = (season: number, round: number) => `/data/rodadas/${season}-${round}.json`;

export function makeRoundFile(season: number, round: number, games: readonly RawGame[], scores: RawScores): RoundScores {
  const out: RoundScores['scores'] = {};
  for (const [id, a] of Object.entries(scores.atletas)) out[id] = { points: a.pontuacao, played: a.entrou_em_campo !== false };
  return { season, round, games: toGames(games), scores: out };
}

/** A round's file from our own site; null when it is not there (the round is not over yet, or the network is off). */
export async function fetchRoundFile(season: number, round: number): Promise<RoundScores | null> {
  try {
    const r = await fetch(roundPath(season, round), { cache: 'no-cache' });
    if (!r.ok) return null;
    const f = (await r.json()) as RoundScores;
    return f.season === season && f.round === round ? f : null;
  } catch {
    return null;
  }
}
