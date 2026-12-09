// CT-14: the league table, computed from every result of the season in our copy (Cartola gives only each club's
// place, DATA.md question 4). A win is 3 points, a draw 1. Clubs level on points keep the order Cartola itself gives
// them (its own place for each club): no tiebreak rule is written here from memory.
import type { Copy } from './data/copy';

export interface Row {
  place: number;
  club: number;
  points: number;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDiff: number;
  /** This round's game: the opponent and whether at home; null if the club does not play this round. */
  thisRound: { opponent: number; home: boolean } | null;
}

export function leagueTable(copy: Pick<Copy, 'results' | 'games'>): Row[] | null {
  if (!copy.results) return null;
  const cartolaPlace = new Map<number, number>();
  const thisRound = new Map<number, Row['thisRound']>();
  for (const g of copy.games) {
    if (g.homePos !== null) cartolaPlace.set(g.home, g.homePos);
    if (g.awayPos !== null) cartolaPlace.set(g.away, g.awayPos);
    thisRound.set(g.home, { opponent: g.away, home: true });
    thisRound.set(g.away, { opponent: g.home, home: false });
  }
  const rows = new Map<number, Omit<Row, 'place'>>();
  const row = (club: number) => {
    let r = rows.get(club);
    if (!r) rows.set(club, (r = { club, points: 0, played: 0, wins: 0, draws: 0, losses: 0, goalsFor: 0, goalsAgainst: 0, goalDiff: 0, thisRound: thisRound.get(club) ?? null }));
    return r;
  };
  for (const club of thisRound.keys()) row(club);
  const add = (club: number, scored: number, conceded: number) => {
    const r = row(club);
    r.played += 1;
    r.goalsFor += scored;
    r.goalsAgainst += conceded;
    r.goalDiff = r.goalsFor - r.goalsAgainst;
    if (scored > conceded) { r.wins += 1; r.points += 3; }
    else if (scored === conceded) { r.draws += 1; r.points += 1; }
    else r.losses += 1;
  };
  for (const g of copy.results) {
    add(g.home, g.homeScore, g.awayScore);
    add(g.away, g.awayScore, g.homeScore);
  }
  const far = Number.MAX_SAFE_INTEGER;
  return [...rows.values()]
    .sort((a, b) => b.points - a.points || (cartolaPlace.get(a.club) ?? far) - (cartolaPlace.get(b.club) ?? far) || a.club - b.club)
    .map((r, i) => ({ ...r, place: i + 1 }));
}
