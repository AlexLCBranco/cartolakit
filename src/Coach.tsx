// CT-13: the coach's card. A coach scores from his whole club and the result (RULES.md, "The coach"), so choosing a
// coach is choosing a club and a result: the card says which club, against whom, where, and each club's place in
// the table. The rule is one tap away, in plain words, with its numbers read from the rules file (CT-2).
import { useState } from 'react';
import rules from '../rules/cartola-rules.json';
import type { Copy, Player } from './data/copy';
import { oddsText, winOdds } from './data/odds';
import { num2 } from './players';

const DIVISOR: number = rules.coach.pointsDivisor;
const WIN_BONUS: number = rules.coach.winBonus;

export interface CoachGame {
  club: string;
  clubPos: number | null;
  opponent: string;
  opponentPos: number | null;
  home: boolean;
  valid: boolean;
}

/** The coach's club and its game in the round, or null when the club has no game. */
export function coachGame(copy: Pick<Copy, 'games' | 'clubs'>, club: number): CoachGame | null {
  const g = copy.games.find((x) => x.home === club || x.away === club);
  if (!g) return null;
  const home = g.home === club;
  const abbr = (id: number) => copy.clubs[id]?.abbr ?? '?';
  return { club: abbr(club), clubPos: home ? g.homePos : g.awayPos, opponent: abbr(home ? g.away : g.home), opponentPos: home ? g.awayPos : g.homePos, home, valid: g.valid };
}

const place = (n: number | null) => (n === null ? '' : ` (${n}º)`);

/** "FLA (1º) joga em casa contra VAS (17º)". */
export const coachGameText = (g: CoachGame) => `${g.club}${place(g.clubPos)} joga ${g.home ? 'em casa' : 'fora'} contra ${g.opponent}${place(g.opponentPos)}`;

/** "Jogadores do FLA nas últimas 5 rodadas: 4,12 pontos por jogo, em média." */
export function recentText(copy: Pick<Copy, 'clubRecent' | 'clubs'>, club: number): string {
  const recent = copy.clubRecent;
  const name = copy.clubs[club]?.abbr ?? '?';
  if (!recent) return 'Ainda não temos os pontos das últimas rodadas.';
  const c = recent.byClub[club];
  const n = recent.rounds.length;
  const when = n === 1 ? 'na última rodada' : `nas últimas ${n} rodadas`;
  if (!c) return `Os jogadores do ${name} não pontuaram ${when}.`;
  return `Jogadores do ${name} ${when}: ${num2(c.average)} pontos por jogo, em média.`;
}

function RecentLine({ copy, club }: { copy: Copy; club: number }) {
  const r = copy.clubRecent;
  const help = r ? `Conta só quem entrou em campo, sem o técnico. Rodadas ${r.rounds[0]} a ${r.rounds[r.rounds.length - 1]}.` : undefined;
  return <p className="coach__recent" data-testid="coach-recent" title={help}>{recentText(copy, club)}</p>;
}

/** CT-28: "Cotação da vitória do FLA: 1,40." from the same copy as the odds tab, or null when there are none. */
export function coachOddsText(copy: Pick<Copy, 'odds' | 'games' | 'clubs'>, club: number): string | null {
  const o = winOdds(copy.odds, copy.games, club);
  return o === null ? null : `Cotação da vitória do ${copy.clubs[club]?.abbr ?? '?'}: ${oddsText(o)}.`;
}

function OddsLine({ copy, club }: { copy: Copy; club: number }) {
  const text = coachOddsText(copy, club);
  if (!text) return null;
  return <p className="coach__odds" data-testid="coach-odds" title="O que as casas de aposta pagam se o clube ganhar. Quanto menor, mais elas acham que ele ganha. Todas as cotações estão na aba Cotações do painel (tecla T).">{text}</p>;
}

/** The coach's rule in plain Portuguese: what a 5-year-old reads when he taps "Como ele pontua?". */
export const COACH_RULE: readonly string[] = [
  'O técnico ganha pontos pelo time dele inteiro.',
  `Somamos os pontos de todos os jogadores do clube que jogaram. Depois dividimos por ${DIVISOR}.`,
  `Se o clube ganhar o jogo, o técnico ganha mais ${WIN_BONUS} ${WIN_BONUS === 1 ? 'ponto' : 'pontos'}.`,
  `Um exemplo de conta: os jogadores fizeram ${DIVISOR * 4} pontos juntos. ${DIVISOR * 4} ÷ ${DIVISOR} = 4. O clube ganhou: 4 + ${WIN_BONUS} = ${4 + WIN_BONUS} pontos.`,
  'Então escolher o técnico é escolher um clube que vai jogar bem e ganhar.',
];

export function CoachLine({ p, copy }: { p: Player; copy: Copy }) {
  const [open, setOpen] = useState(false);
  const g = coachGame(copy, p.club);
  return (
    <div className="coach" data-testid="coach">
      <p className="coach__game" data-testid="coach-game">
        {g ? coachGameText(g) : <span className="muted">O clube dele não joga nesta rodada.</span>}
        {g && !g.valid && <span className="muted"> · não conta</span>}
      </p>
      <RecentLine copy={copy} club={p.club} />
      <OddsLine copy={copy} club={p.club} />
      <button
        type="button"
        className="coach__rule-button"
        aria-expanded={open}
        title="Mostra, com palavras simples, como o técnico ganha pontos."
        onPointerDown={(e) => e.stopPropagation()}
        onClick={() => setOpen((o) => !o)}
      >
        {open ? 'Fechar' : 'Como ele pontua?'}
      </button>
      {open && (
        <div className="coach__rule" data-testid="coach-rule" onPointerDown={(e) => e.stopPropagation()}>
          {COACH_RULE.map((line) => <p key={line}>{line}</p>)}
        </div>
      )}
    </div>
  );
}
