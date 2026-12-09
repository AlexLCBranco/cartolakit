// CT-19: how the frozen team did. Every player's score is Cartola's own (the round's file, round-files.ts): shown,
// never computed by us. We only add them up, with the captain's score multiplied by the rules file's multiplier
// (RULES.md, "The captain"); in 11 saved 2026 teams that sum equals Cartola's own team total (DATA.md, question 7).
// No bench swaps: the app has no bench yet (CT-11), so a player who did not go on the field counts 0 here.
import type { RoundScores } from './rounds';
import { CAPTAIN_MULTIPLIER, type Team } from './team';

export interface ResultLine {
  id: number;
  /** His score in the round; null when Cartola has none for him (he did not play). */
  points: number | null;
  captain: boolean;
  /** What he adds to the total: his score, times the multiplier for the captain. */
  counted: number;
}

export interface RoundResult { lines: ResultLine[]; captainBonus: number; total: number }

const round2 = (n: number) => Math.round(n * 100) / 100;

export function roundResult(team: Pick<Team, 'players' | 'captain'>, final: Pick<RoundScores, 'scores'>, multiplier = CAPTAIN_MULTIPLIER): RoundResult {
  let captainBonus = 0;
  const lines = team.players.map((id) => {
    const s = final.scores[id];
    const points = s && s.played ? s.points : null;
    const captain = team.captain === id;
    const counted = (points ?? 0) * (captain ? multiplier : 1);
    if (captain) captainBonus = round2(counted - (points ?? 0));
    return { id, points, captain, counted: round2(counted) };
  });
  return { lines, captainBonus, total: round2(lines.reduce((sum, l) => sum + l.counted, 0)) };
}
