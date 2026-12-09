// CT-11: the bench, its own place beside the pitch. One place per position of the formation; nothing is placed there
// by itself. A click on an empty place lists that position's players in the user's ranking order; the ones the price
// rule leaves out are greyed, with the reason in words. A reserve who breaks the rule after a starter changes turns
// red at once. The rules come from the rules file (src/bench.ts).
import { useState } from 'react';
import type { Copy, Player } from './data/copy';
import type { Lists } from './lists';
import { num2 } from './players';
import { formationById } from './ranking-rules';
import { benchOf, benchPositions, BENCH_RULES, luxuryOf, priceProblem, type PriceProblem } from './bench';
import type { Team } from './team';

interface Props {
  copy: Copy;
  team: Team;
  lists: Lists;
  readOnly?: boolean;
  onPut: (p: Player) => void;
  onRemove: (id: number) => void;
  onLuxury: (id: number) => void;
  /** CT-12: the first usable card of the luxury reserve list, offered for the luxury place; one click accepts. */
  offer?: { p: Player; onAccept: () => void } | null;
}

/** The rule in words, for a greyed player or a red place. */
export function priceReason(p: Pick<Player, 'name' | 'price'>, problem: PriceProblem, positionName: string): string {
  const c = problem.cheapest;
  const more = problem.samePriceAllowed ? 'mais' : 'o mesmo ou mais';
  return `${p.name} custa C$ ${num2(p.price)}. ${c.name} é o titular mais barato de ${positionName} e custa C$ ${num2(c.price)}. No Cartola, o reserva não pode custar ${more} que um titular da posição dele.`;
}

export function Bench({ copy, team, lists, readOnly = false, onPut, onRemove, onLuxury, offer }: Props) {
  const [choosing, setChoosing] = useState<number | null>(null);
  const byId = new Map(copy.players.map((p) => [p.id, p]));
  const places = benchPositions(formationById(team.formation), copy.positions);
  const bench = benchOf(team);
  const luxury = luxuryOf(team);
  const name = (position: number) => copy.positions[position]?.name ?? '';
  return (
    <section className="bench" aria-label="Banco de reservas" data-testid="bench">
      <h3 className="bench__title">Banco de reservas</h3>
      {!readOnly && <p className="bench__help">Um reserva para cada posição. Ele só entra se o titular da posição dele não jogar.</p>}
      <div className="bench__places">
        {places.map((position) => {
          const p = bench.map((id) => byId.get(id)).find((x) => x?.position === position) ?? null;
          if (!p) {
            return (
              <div key={position} className="bench__place bench__place--empty" data-testid="bench-empty" data-position={name(position)}>
                {readOnly ? <span>{name(position)}</span> : (
                  <button type="button" aria-expanded={choosing === position} onClick={() => setChoosing(choosing === position ? null : position)} title={`Escolha o reserva de ${name(position)} na sua lista.`}>
                    + {name(position)}
                  </button>
                )}
              </div>
            );
          }
          const isLuxury = luxury === p.id;
          const problem = priceProblem(p, team, byId, isLuxury);
          return (
            <div key={position} className={`bench__place${problem ? ' bench__place--bad' : ''}${isLuxury ? ' bench__place--luxury' : ''}`} data-testid="bench-place" data-player={p.id} data-bad={problem ? 'true' : 'false'}>
              <span className="bench__pos">{name(position)}</span>
              <span className="bench__name">{p.name}</span>
              <span className="bench__meta">{copy.clubs[p.club]?.abbr ?? '?'} · C$ {num2(p.price)}</span>
              {problem && <span className="bench__bad-tag">Caro demais</span>}
              {!readOnly && (
                <span className="bench__buttons">
                  <button
                    type="button"
                    className={`bench__luxury${isLuxury ? ' bench__luxury--on' : ''}`}
                    data-testid="luxury"
                    aria-pressed={isLuxury}
                    aria-label={isLuxury ? `${p.name} é o reserva de luxo. Clique para tirar.` : `Fazer ${p.name} reserva de luxo`}
                    title="Reserva de luxo: se ele fizer mais pontos que o titular da posição dele que fez menos, ele entra no lugar. Só um reserva pode ser de luxo."
                    onClick={() => onLuxury(p.id)}
                  >
                    RL
                  </button>
                  <button type="button" className="bench__remove" aria-label={`Tirar ${p.name} do banco`} title={`Tirar ${p.name} do banco.`} onClick={() => onRemove(p.id)}>×</button>
                </span>
              )}
              {readOnly && isLuxury && <span className="bench__luxury bench__luxury--on" data-testid="luxury-mark">RL</span>}
            </div>
          );
        })}
      </div>
      {places.map((position) => {
        const p = bench.map((id) => byId.get(id)).find((x) => x?.position === position);
        const problem = p ? priceProblem(p, team, byId, luxury === p.id) : null;
        return p && problem ? <p key={position} className="bench__bad-note" role="alert" data-testid="bench-reason">{priceReason(p, problem, name(position))} Troque o reserva ou o titular.</p> : null;
      })}
      {offer && !readOnly && luxury !== offer.p.id && (
        <p className="bench__offer" data-testid="luxury-offer">
          Sua lista de reserva de luxo sugere {offer.p.name} ({name(offer.p.position)}).{' '}
          <button type="button" onClick={offer.onAccept} title={`Põe ${offer.p.name} no banco como reserva de luxo.`}>Usar {offer.p.name}</button>
        </p>
      )}
      {choosing !== null && !readOnly && places.includes(choosing) && (
        <Chooser copy={copy} team={team} lists={lists} position={choosing} byId={byId} onPick={(p) => { onPut(p); setChoosing(null); }} onClose={() => setChoosing(null)} />
      )}
      {BENCH_RULES.priceRule === null && !readOnly && <p className="bench__help">Ainda não sabemos a regra de preço do banco. O site não confere o preço dos reservas.</p>}
    </section>
  );
}

function Chooser({ copy, team, lists, position, byId, onPick, onClose }: { copy: Copy; team: Team; lists: Lists; position: number; byId: ReadonlyMap<number, Player>; onPick: (p: Player) => void; onClose: () => void }) {
  const posName = copy.positions[position]?.name ?? '';
  const ranked = (lists.ranked[position] ?? []).map((id) => byId.get(id)).filter((p): p is Player => p !== undefined);
  const free = ranked.filter((p) => !team.players.includes(p.id) && !benchOf(team).includes(p.id));
  const noStarter = !team.players.some((id) => byId.get(id)?.position === position);
  return (
    <div className="bench__chooser" role="dialog" aria-label={`Escolher o reserva de ${posName}`} data-testid="bench-chooser">
      <div className="bench__chooser-bar">
        <b>Reserva de {posName}</b>
        <button type="button" onClick={onClose}>Fechar</button>
      </div>
      {ranked.length === 0 && <p className="placeholder">Sua lista de {posName} está vazia. Ponha jogadores nela primeiro.</p>}
      {ranked.length > 0 && free.length === 0 && <p className="placeholder">Todos da sua lista de {posName} já estão no time.</p>}
      {free.length > 0 && noStarter && BENCH_RULES.priceRule && <p className="bench__help">Ainda não tem titular de {posName} no campo. O preço do reserva é conferido quando tiver.</p>}
      <ol className="bench__options">
        {free.map((p) => {
          const problem = priceProblem(p, team, byId);
          return (
            <li key={p.id}>
              <button type="button" className="bench__option" data-testid="bench-option" data-player={p.id} disabled={problem !== null} aria-disabled={problem !== null} onClick={() => onPick(p)}>
                <span className="bench__option-rank">{ranked.indexOf(p) + 1}.</span>
                <span className="bench__name">{p.name}</span>
                <span className="bench__meta">{copy.clubs[p.club]?.abbr ?? '?'} · C$ {num2(p.price)}</span>
              </button>
              {problem && <span className="bench__reason" data-testid="option-reason">{priceReason(p, problem, posName)}</span>}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
