// The round's games, always on screen (CT-4): one compact chip per game, home on the left. Clicking a game shows only
// its two clubs in the player browser (CT-5).
import type { Copy, Game } from './data/copy';
import { countdownText, kickoffText, lineupBeforeClose } from './games';
import { clubChecked, type Starts } from './starts';
import { RestLine } from './TeamWindow';
import { usePresent } from './present';

const pos = (n: number | null) => (n === null ? '' : `${n}º`);

type Clubs = (clubs: number[]) => void;

interface StripProps { copy: Copy; now: number; onPoint: Clubs; onPick: Clubs; starts: Starts; onLineups: (g: Game) => void; onClub: (club: number) => void }

export function GamesStrip({ copy, now, onPoint, onPick, starts, onLineups, onClub }: StripProps) {
  return (
    <section className="games-strip" aria-label="Jogos da rodada">
      <div className="games-strip__head">
        <h2>Jogos da {copy.roundName}</h2>
        <p className="countdown" data-testid="countdown" aria-live="off">{countdownText(copy.marketClose, now)}</p>
      </div>
      <ul className="games">
        {copy.games.map((g) => (
          <GameChip key={g.id} game={g} copy={copy} onPoint={onPoint} onPick={onPick} starts={starts} onLineups={onLineups} onClub={onClub} />
        ))}
      </ul>
    </section>
  );
}

function GameChip({ game, copy, onPoint, onPick, starts, onLineups, onClub }: { game: Game; copy: Copy; onPoint: Clubs; onPick: Clubs; starts: Starts; onLineups: (g: Game) => void; onClub: (club: number) => void }) {
  const home = copy.clubs[game.home];
  const away = copy.clubs[game.away];
  const early = game.valid && lineupBeforeClose(game, copy.marketClose);
  const point = () => onPoint([game.home, game.away]);
  const leave = () => onPoint([]);
  const pick = () => onPick([game.home, game.away]);
  const done = clubChecked(starts, game.home) && clubChecked(starts, game.away);
  const present = usePresent();
  const name = (c: typeof home, n: number | null) => `${c?.name ?? '?'}${n === null ? '' : ` (${n}º)`}`;
  return (
    <li
      className={`game${game.valid ? '' : ' game--void'}`}
      data-testid="game"
      tabIndex={0}
      title={`${name(home, game.homePos)} × ${name(away, game.awayPos)}${game.stadium ? `, no ${game.stadium}` : ''}. Clique para ver só os jogadores destes dois times.`}
      role="button"
      onMouseEnter={point}
      onMouseLeave={leave}
      onFocus={point}
      onBlur={leave}
      onClick={pick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          pick();
        }
      }}
    >
      <div className="game__teams">
        <ClubButton abbr={home?.abbr ?? '?'} onClick={() => onClub(game.home)} />
        <span className="game__pos">{pos(game.homePos)}</span>
        <span className="game__x">×</span>
        <span className="game__pos">{pos(game.awayPos)}</span>
        <ClubButton abbr={away?.abbr ?? '?'} onClick={() => onClub(game.away)} />
      </div>
      <div className="game__when">{kickoffText(game.kickoff)}</div>
      <RestLine copy={copy} game={game} />
      {early && (
        <div className="badge badge--early" title="Este jogo começa até 1 hora depois do mercado fechar. Os times mostram a escalação mais ou menos 1 hora antes do jogo. Então você vê quem joga antes de fechar o seu time.">
          Escalação antes
        </div>
      )}
      {!present && <button
        type="button"
        className={`game__lineups${early ? (done ? ' game__lineups--done' : ' game__lineups--ask') : ''}`}
        data-testid="lineups-button"
        title={early ? 'Marque quem vai começar jogando, com o link para a escalação de cada time no X.' : 'Os perfis dos dois times no X, onde eles mostram a escalação.'}
        onClick={(e) => { e.stopPropagation(); onLineups(game); }}
        onKeyDown={(e) => e.stopPropagation()}
      >
        {early ? (done ? 'Escalação conferida ✓' : 'Conferir quem joga') : 'Escalações no X'}
      </button>}
      {!game.valid && (
        <div className="badge badge--void" title="Este jogo não vale pontos nesta rodada do Cartola.">
          Não conta na rodada
        </div>
      )}
    </li>
  );
}

/** CT-17: a club's name opens its team window (and not the game's player filter). */
function ClubButton({ abbr, onClick }: { abbr: string; onClick: () => void }) {
  return (
    <button
      type="button"
      className="game__club"
      data-testid="club-button"
      title={`Ver os últimos e os próximos jogos do ${abbr}, em todos os campeonatos.`}
      onClick={(e) => { e.stopPropagation(); onClick(); }}
      onKeyDown={(e) => e.stopPropagation()}
    >
      {abbr}
    </button>
  );
}
