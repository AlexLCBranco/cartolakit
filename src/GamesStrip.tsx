// The round's games, always on screen (CT-4): one compact chip per game, home on the left.
import type { Copy, Game } from './data/copy';
import { countdownText, kickoffText, lineupBeforeClose } from './games';

const pos = (n: number | null) => (n === null ? '' : `${n}º`);

export function GamesStrip({ copy, now, onPoint }: { copy: Copy; now: number; onPoint: (clubs: number[]) => void }) {
  return (
    <section className="games-strip" aria-label="Jogos da rodada">
      <div className="games-strip__head">
        <h2>Jogos da {copy.roundName}</h2>
        <p className="countdown" data-testid="countdown" aria-live="off">{countdownText(copy.marketClose, now)}</p>
      </div>
      <ul className="games">
        {copy.games.map((g) => (
          <GameChip key={g.id} game={g} copy={copy} onPoint={onPoint} />
        ))}
      </ul>
    </section>
  );
}

function GameChip({ game, copy, onPoint }: { game: Game; copy: Copy; onPoint: (clubs: number[]) => void }) {
  const home = copy.clubs[game.home];
  const away = copy.clubs[game.away];
  const early = game.valid && lineupBeforeClose(game, copy.marketClose);
  const point = () => onPoint([game.home, game.away]);
  const leave = () => onPoint([]);
  const name = (c: typeof home, n: number | null) => `${c?.name ?? '?'}${n === null ? '' : ` (${n}º)`}`;
  return (
    <li
      className={`game${game.valid ? '' : ' game--void'}`}
      data-testid="game"
      tabIndex={0}
      title={`${name(home, game.homePos)} × ${name(away, game.awayPos)}${game.stadium ? `, no ${game.stadium}` : ''}`}
      onMouseEnter={point}
      onMouseLeave={leave}
      onFocus={point}
      onBlur={leave}
    >
      <div className="game__teams">
        <span className="game__club">{home?.abbr ?? '?'}</span>
        <span className="game__pos">{pos(game.homePos)}</span>
        <span className="game__x">×</span>
        <span className="game__pos">{pos(game.awayPos)}</span>
        <span className="game__club">{away?.abbr ?? '?'}</span>
      </div>
      <div className="game__when">{kickoffText(game.kickoff)}</div>
      {early && (
        <div className="badge badge--early" title="Este jogo começa até 1 hora depois do mercado fechar. Os times mostram a escalação mais ou menos 1 hora antes do jogo. Então você vê quem joga antes de fechar o seu time.">
          Escalação antes do fechamento
        </div>
      )}
      {!game.valid && (
        <div className="badge badge--void" title="Este jogo não vale pontos nesta rodada do Cartola.">
          Não conta na rodada
        </div>
      )}
    </li>
  );
}
