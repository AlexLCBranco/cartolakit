// CT-15: the user's check of who really starts. A game on the strip opens this box: per club, a link to its profile
// on X (where it posts the lineup) and the user's ranked and notable players of that club, to tick who starts.
import { createContext, useContext, useEffect, useRef } from 'react';
import type { Copy, Game, Player } from './data/copy';
import { kickoffText, lineupBeforeClose, stadiumText } from './games';
import type { Lists } from './lists';
import { clubChecked, listedOf, xProfile, type Starts } from './starts';

export interface StartsView {
  /** His club was checked and he was not ticked. */
  flagged: (p: Pick<Player, 'id' | 'club'>) => boolean;
  /** For a flagged player in the team: who would take his place, and the click that does it. */
  swap: (p: Player) => Player | null;
  accept: (out: Player, into: Player) => void;
}
export const StartsContext = createContext<StartsView>({ flagged: () => false, swap: () => null, accept: () => {} });
export const useStarts = () => useContext(StartsContext);

/** The mark on a card, a line or a place of the pitch. */
export function NotStartingFlag({ p, compact = false }: { p: Pick<Player, 'id' | 'club' | 'name'>; compact?: boolean }) {
  const { flagged } = useStarts();
  if (!flagged(p)) return null;
  return (
    <span className="flag-out" data-testid="not-starting" title={`Você conferiu a escalação do time dele e ${p.name} não está entre os titulares.`}>
      {compact ? 'Fora da escalação' : 'Não está na escalação'}
    </span>
  );
}

interface Props {
  copy: Copy;
  game: Game;
  lists: Lists;
  starts: Starts;
  onTick: (club: number, id: number) => void;
  onClose: () => void;
}

export function LineupCheck({ copy, game, lists, starts, onTick, onClose }: Props) {
  const byId = new Map(copy.players.map((p) => [p.id, p]));
  const ask = game.valid && lineupBeforeClose(game, copy.marketClose);
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d || d.open) return;
    if (d.showModal) d.showModal();
    else d.setAttribute('open', '');
  }, []);
  const name = (club: number) => copy.clubs[club]?.abbr ?? '?';
  return (
    <dialog ref={ref} className="lineups" aria-label={`Escalações: ${name(game.home)} × ${name(game.away)}`} onClose={onClose} onCancel={onClose}>
      <div className="lineups__bar">
        <h2>Quem joga: {name(game.home)} × {name(game.away)}</h2>
        <button type="button" onClick={onClose}>Fechar</button>
      </div>
      <p className="lineups__where" data-testid="game-where">{stadiumText(game)} · {kickoffText(game.kickoff)}</p>
      {ask ? (
        <p className="lineups__help">
          Os times mostram a escalação no X mais ou menos 1 hora antes do jogo. Abra o perfil do time, veja a foto da escalação e marque aqui quem vai começar jogando.
          Quem você não marcar ganha o aviso “Não está na escalação”.
        </p>
      ) : (
        <p className="lineups__help">Este jogo começa mais de 1 hora depois do mercado fechar. A escalação sai tarde demais, então não precisa marcar ninguém.</p>
      )}
      <div className="lineups__clubs">
        {[game.home, game.away].map((club) => {
          const players = listedOf(lists, byId, club);
          const x = xProfile(club);
          const ticked = starts.ticked[club] ?? [];
          return (
            <section key={club} className="lineups__club" aria-label={name(club)}>
              <h3>{name(club)}</h3>
              {x ? (
                <a href={x} target="_blank" rel="noopener noreferrer" data-testid="x-link">Ver a escalação no X ↗</a>
              ) : (
                <p className="placeholder">Ainda não temos o endereço deste time no X.</p>
              )}
              {ask && (players.length === 0 ? (
                <p className="placeholder">Nenhum jogador deste time está nas suas listas.</p>
              ) : (
                <>
                  <ul className="lineups__players">
                    {players.map((p) => (
                      <li key={p.id}>
                        <label>
                          <input type="checkbox" checked={ticked.includes(p.id)} onChange={() => onTick(club, p.id)} />
                          <span>{p.name}</span>
                          <span className="muted">{copy.positions[p.position]?.name ?? ''}</span>
                        </label>
                      </li>
                    ))}
                  </ul>
                  <p className="lineups__count" data-testid="lineup-count">
                    {clubChecked(starts, club) ? `${players.filter((p) => ticked.includes(p.id)).length} de ${players.length} marcados como titulares.` : 'Ninguém marcado ainda.'}
                  </p>
                </>
              ))}
            </section>
          );
        })}
      </div>
    </dialog>
  );
}
