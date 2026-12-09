// CT-17: the team window. Clicking a club (on a game of the strip or in the table) shows whether it has been playing:
// its last five games and next three in every competition, and its days of rest around this round's game. Laid out
// like footykit's team calendar cards: the result letter, the score, home or away, the competition.
import { useEffect, useRef } from 'react';
import { clubGamesStale, type ClubGame } from './data/club-games';
import type { Copy, Game } from './data/copy';
import { whenText } from './format';
import { kickoffText } from './games';
import { daysText, lastAndNext, restAround, resultOf, roundGameOf, type Rest } from './rest';

const RESULT_WORD = { V: 'Vitória', E: 'Empate', D: 'Derrota' } as const;

const where = (g: ClubGame) => (g.neutral ? 'campo neutro' : g.home ? 'em casa' : 'fora');

/** The two numbers, for one club, or null when it has no game this round or no games in the copy. */
export function clubRest(copy: Copy, club: number): Rest | null {
  const games = copy.clubGames?.byClub[club]?.games;
  const game = roundGameOf(copy.games, club);
  if (!games || !game) return null;
  return restAround(games, game.kickoff);
}

/**
 * The one short line on a game's chip, both clubs: "FLA 3d → 42d · CHA 8d → –" (days since the game before → days
 * until the game after). One line only, so the strip does not grow and the lists below keep their room.
 */
export function RestLine({ copy, game }: { copy: Copy; game: Pick<Game, 'home' | 'away'> }) {
  const sides = [game.home, game.away].map((club) => ({ abbr: copy.clubs[club]?.abbr ?? '?', rest: clubRest(copy, club) }));
  if (sides.every((s) => !s.rest)) return null;
  const short = (n: { days: number } | null | undefined) => (n ? `${n.days}d` : '–');
  const words = ({ abbr, rest }: (typeof sides)[number]) => {
    if (!rest) return `${abbr}: ainda não temos os jogos.`;
    const before = rest.before ? `${daysText(rest.before.days)} desde o jogo anterior` : 'não achamos o jogo anterior';
    const after = rest.after ? `${daysText(rest.after.days)} até o próximo jogo` : 'o próximo jogo ainda não foi marcado';
    return `${abbr}: ${before}, ${after}.`;
  };
  const title = ['Dias de descanso: antes → depois deste jogo.', ...sides.map(words), 'Clique no nome de um time para ver os jogos dele.'].join('\n');
  return (
    <div className="game__rest" data-testid="rest-line" title={title}>
      {sides.map((s) => `${s.abbr} ${short(s.rest?.before)} → ${short(s.rest?.after)}`).join(' · ')}
    </div>
  );
}

export function TeamWindow({ copy, club, now, onClose }: { copy: Copy; club: number; now: number; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d || d.open) return;
    if (d.showModal) d.showModal();
    else d.setAttribute('open', '');
  }, []);
  const abbr = copy.clubs[club]?.abbr ?? '?';
  const cg = copy.clubGames;
  const mine = cg?.byClub[club];
  const name = mine?.name ?? abbr;
  const game = roundGameOf(copy.games, club);
  const rest = mine && game ? restAround(mine.games, game.kickoff) : null;
  const { last, next } = mine ? lastAndNext(mine.games, now) : { last: [], next: [] };
  const opp = (g: ClubGame) => (g.opponent.club !== null ? copy.clubs[g.opponent.club]?.abbr ?? g.opponent.name : g.opponent.name);

  return (
    <dialog ref={ref} className="lineups team-window" aria-label={`Jogos do ${name}`} onClose={onClose} onCancel={onClose} data-testid="team-window">
      <div className="lineups__bar">
        <h2>{name}: últimos e próximos jogos</h2>
        <button type="button" onClick={onClose}>Fechar</button>
      </div>
      {!mine ? (
        <p className="placeholder" role="status">Ainda não temos os jogos deste time. Eles aparecem quando a nossa cópia conseguir ler os jogos de todos os campeonatos.</p>
      ) : (
        <>
          {game ? (
            <div className="rest" data-testid="rest">
              <RestBox
                label="Descanso antes do jogo da rodada"
                testid="rest-before"
                days={rest?.before?.days ?? null}
                detail={rest?.before ? `O jogo anterior foi em ${kickoffText(rest.before.game.date)}, contra ${opp(rest.before.game)} (${rest.before.game.comp}).` : 'Não achamos nenhum jogo antes deste.'}
              />
              <RestBox
                label="Do jogo da rodada até o próximo"
                testid="rest-after"
                days={rest?.after?.days ?? null}
                detail={rest?.after ? `O próximo é em ${kickoffText(rest.after.game.date)}, contra ${opp(rest.after.game)} (${rest.after.game.comp}).` : 'O próximo jogo ainda não foi marcado.'}
              />
            </div>
          ) : (
            <p className="placeholder">{abbr} não joga nesta rodada.</p>
          )}
          <p className="lineups__help">
            Dias contados no calendário: um jogo no domingo e outro na quarta são 3 dias. Contam jogos de todos os campeonatos. No placar, os gols do {abbr} vêm primeiro.
          </p>
          <div className="lineups__clubs">
            <section aria-label="Últimos jogos">
              <h3>Últimos {last.length === 1 ? 'jogo' : `${last.length} jogos`}</h3>
              {last.length === 0 ? <p className="placeholder">Nenhum jogo ainda.</p> : (
                <ol className="tw-games" data-testid="last-games">{last.map((g) => <GameLine key={g.id} g={g} opp={opp(g)} />)}</ol>
              )}
            </section>
            <section aria-label="Próximos jogos">
              <h3>Próximos {next.length === 1 ? 'jogo' : `${next.length} jogos`}</h3>
              {next.length === 0 ? <p className="placeholder">Nenhum jogo marcado ainda.</p> : (
                <ol className="tw-games" data-testid="next-games">{next.map((g) => <GameLine key={g.id} g={g} opp={opp(g)} />)}</ol>
              )}
            </section>
          </div>
        </>
      )}
      {cg && (
        <p className={`tw-source${clubGamesStale(cg, now) ? ' tw-source--old' : ''}`} data-testid="club-games-source">
          {clubGamesStale(cg, now) ? `Estes jogos são de ${whenText(cg.copiedAt)}. Faz tempo que não conseguimos atualizar.` : `Jogos copiados do ESPN em ${whenText(cg.copiedAt)}.`}
        </p>
      )}
    </dialog>
  );
}

function RestBox({ label, days, detail, testid }: { label: string; days: number | null; detail: string; testid: string }) {
  return (
    <div className="rest__box" data-testid={testid}>
      <div className="rest__label">{label}</div>
      <div className="rest__days">{days === null ? '–' : daysText(days)}</div>
      <div className="rest__detail">{detail}</div>
    </div>
  );
}

function GameLine({ g, opp }: { g: ClubGame; opp: string }) {
  const r = resultOf(g);
  return (
    <li className={`tw-game${g.league ? '' : ' tw-game--other'}`} data-testid="tw-game" data-comp={g.comp}>
      <span className="tw-game__when">{kickoffText(g.date)}</span>
      <span className="tw-game__comp">{g.comp}</span>
      <span className="tw-game__line">
        {r && <span className={`tw-res tw-res--${r}`} title={RESULT_WORD[r]}>{r}</span>}
        <span>{where(g) === 'fora' ? `${opp}, fora` : where(g) === 'em casa' ? `${opp}, em casa` : `${opp}, campo neutro`}</span>
        {g.played && (r ? <span className="tw-game__score">{g.goalsFor} × {g.goalsAgainst}</span> : <span className="muted">sem placar</span>)}
      </span>
    </li>
  );
}
