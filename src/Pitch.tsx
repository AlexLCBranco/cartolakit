// CT-10: your team on a pitch, beside the rankings, live as you pick. Each place shows the player, his club, his
// price, his trust colour (CT-8), the lineup mark of his game (CT-4) and the captain's armband. A click on a player
// takes him off; the C beside him makes him captain. "Ver campo grande" shows the pitch big, for a video's last shot.
import { createContext, useContext, useEffect, useState } from 'react';
import type { Copy, Player } from './data/copy';
import { lineupBeforeClose } from './games';
import { useClubLit } from './highlight';
import { num2 } from './players';
import { formationById, FORMATIONS } from './ranking-rules';
import { TRUST_WORD, useTrust } from './trust';
import { NotStartingFlag, useStarts } from './Lineups';
import { Brand, usePresent } from './present';
import { Bench } from './BenchView';
import type { Lists } from './lists';
import { CAPTAIN_MULTIPLIER, isCoach, money, parseBudget, placesFor, STARTING_BUDGET, type Team } from './team';

/** What the lists need to know about the team: who is on it, and the click that adds or takes off. */
export const TeamContext = createContext<{ inTeam: ReadonlySet<number>; toggle: (p: Player) => void }>({ inTeam: new Set(), toggle: () => {} });
export const useInTeam = (id: number) => {
  const { inTeam, toggle } = useContext(TeamContext);
  return { inTeam: inTeam.has(id), toggle };
};

interface Props {
  copy: Copy;
  team: Team;
  /** The last thing worth saying: a full position, or who left at a formation change. */
  message: string | null;
  onRemove: (id: number) => void;
  onCaptain: (p: Player) => void;
  onFormation: (id: number) => void;
  onBudget: (budget: number) => void;
  /** CT-11: the bench is chosen from the user's rankings. */
  lists: Lists;
  onBenchPut: (p: Player) => void;
  onBenchRemove: (id: number) => void;
  onLuxury: (id: number) => void;
  luxuryOffer?: { p: Player; onAccept: () => void } | null;
  /** CT-18: the round is frozen: the team is shown as it was at the close, and nothing on it can change. */
  readOnly?: boolean;
}

// Rows from the attack down to the goal; the full-backs stand at both ends of the centre-backs' row.
const ROWS = ['ata', 'mei', 'def', 'gol'] as const;

export function Pitch(props: Props) {
  const [big, setBig] = useState(false);
  useEffect(() => {
    if (!big) return;
    const onKey = (e: globalThis.KeyboardEvent) => e.key === 'Escape' && setBig(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [big]);
  const { copy, team, message, onFormation, onBudget } = props;
  const byId = new Map(copy.players.map((p) => [p.id, p]));
  const m = money(team, byId);
  const present = usePresent();
  return (
    <section className="team" aria-label="Seu time">
      <div className="team__bar">
        <h2>Seu time</h2>
        {present ? <span className="team__formation" data-testid="formation-name">{formationById(team.formation)?.name}</span> : <label className="team__formation">
          <span>Formação</span>
          <select value={team.formation} disabled={props.readOnly} onChange={(e) => onFormation(Number(e.target.value))} aria-label="Formação do time" title="Quantos jogadores de cada posição entram no time.">
            {FORMATIONS.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
          </select>
        </label>}
        <button type="button" onClick={() => setBig(true)} title="Mostra o campo grande, na tela toda. Aperte Esc para voltar.">Ver campo grande</button>
      </div>
      <Money key={m.budget} price={m.price} budget={m.budget} left={m.left} over={m.over} onBudget={onBudget} readOnly={props.readOnly} present={present} />
      {message && <p className="team__message" role="status" data-testid="team-message">{message}</p>}
      <Field {...props} />
      <Bench copy={copy} team={team} lists={props.lists} readOnly={props.readOnly || present} onPut={props.onBenchPut} onRemove={props.onBenchRemove} onLuxury={props.onLuxury} offer={props.luxuryOffer} />
      {team.players.length === 0 && !props.readOnly && <p className="placeholder team__help">Clique num jogador das suas listas para pôr ele no campo.</p>}
      {big && (
        <div className="pitch-big" role="dialog" aria-modal="true" aria-label="Seu time no campo grande" data-testid="pitch-big">
          <div className="pitch-big__bar">
            <h2>Seu time · {formationById(team.formation)?.name} · {copy.roundName}</h2>
            <span className={`pitch-big__money${m.over ? ' money--over' : ''}`}>C$ {num2(m.price)}</span>
            <button type="button" onClick={() => setBig(false)}>Voltar</button>
          </div>
          <div className="pitch-big__brand"><Brand /></div>
          <Field {...props} big />
          <div className="pitch-big__bench"><Bench copy={copy} team={team} lists={props.lists} readOnly onPut={props.onBenchPut} onRemove={props.onBenchRemove} onLuxury={props.onLuxury} /></div>
        </div>
      )}
    </section>
  );
}

function Money({ price, budget, left, over, onBudget, readOnly = false, present = false }: { price: number; budget: number; left: number; over: boolean; onBudget: (n: number) => void; readOnly?: boolean; present?: boolean }) {
  const [text, setText] = useState(num2(budget));
  const [bad, setBad] = useState(false);
  const commit = () => {
    const n = parseBudget(text);
    setBad(n === null);
    if (n !== null) onBudget(n);
  };
  return (
    <div className={`money${over ? ' money--over' : ''}`} data-testid="money" data-over={over}>
      <span title="Quanto custam juntos os jogadores que estão no campo.">Time: <b data-testid="team-price">C$ {num2(price)}</b></span>
      {present ? <span>Você tem: <b data-testid="budget-text">C$ {num2(budget)}</b></span> : <label title={`Quanto você tem no Cartola para gastar, em cartoletas. Cada pessoa tem um valor. No começo da temporada todo mundo tem ${STARTING_BUDGET}.`}>
        Você tem: C$
        <input
          className="money__budget"
          value={text}
          inputMode="decimal"
          readOnly={readOnly}
          aria-label="Quanto você tem para gastar, em cartoletas"
          aria-invalid={bad}
          onChange={(e) => setText(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => e.key === 'Enter' && commit()}
        />
      </label>}
      <span data-testid="money-left">
        {over ? <>Passou: <b>C$ {num2(-left)}</b>. Tire alguém ou troque por um mais barato.</> : <>Sobra: <b>C$ {num2(left)}</b></>}
      </span>
      {bad && <span className="money__bad">Escreva só o número, por exemplo 104,37.</span>}
    </div>
  );
}

function Field({ copy, team, onRemove, onCaptain, big = false, readOnly = false }: Props & { big?: boolean }) {
  const formation = formationById(team.formation);
  const byId = new Map(copy.players.map((p) => [p.id, p]));
  const posByAbbr = new Map(Object.entries(copy.positions).map(([id, p]) => [p.abbr, Number(id)]));
  /** The places of one position: its players in the order placed, then empty places. */
  const places = (abbr: string): (Player | null)[] => {
    const position = posByAbbr.get(abbr);
    if (position === undefined) return [];
    const n = placesFor(formation, copy.positions, position);
    const on = team.players.map((id) => byId.get(id)).filter((p): p is Player => p?.position === position);
    return Array.from({ length: n }, (_, i) => on[i] ?? null);
  };
  const slot = (abbr: string, p: Player | null, i: number) => (
    <Slot key={p ? p.id : `${abbr}-${i}`} p={p} copy={copy} positionName={copy.positions[posByAbbr.get(abbr) ?? -1]?.name ?? abbr} captain={p !== null && team.captain === p.id} onRemove={onRemove} onCaptain={onCaptain} readOnly={readOnly} />
  );
  const coach = places('tec');
  return (
    <div className={`pitch${big ? ' pitch--big' : ''}`} data-testid="pitch">
      {ROWS.map((row) => {
        if (row === 'def') {
          const [lat, zag] = [places('lat'), places('zag')];
          const half = Math.ceil(lat.length / 2);
          return (
            <div key="def" className="pitch__row">
              {lat.slice(0, half).map((p, i) => slot('lat', p, i))}
              {zag.map((p, i) => slot('zag', p, i))}
              {lat.slice(half).map((p, i) => slot('lat', p, half + i))}
            </div>
          );
        }
        return <div key={row} className="pitch__row">{places(row).map((p, i) => slot(row, p, i))}</div>;
      })}
      {coach.length > 0 && <div className="pitch__coach">{coach.map((p, i) => slot('tec', p, i))}</div>}
    </div>
  );
}

function Slot({ p, copy, positionName, captain, onRemove, onCaptain, readOnly }: { p: Player | null; copy: Copy; positionName: string; captain: boolean; onRemove: (id: number) => void; onCaptain: (p: Player) => void; readOnly: boolean }) {
  if (!p) {
    return (
      <div className="slot slot--empty" data-testid="slot-empty" data-position={positionName}>
        <span>{positionName}</span>
      </div>
    );
  }
  return <FilledSlot p={p} copy={copy} captain={captain} onRemove={onRemove} onCaptain={onCaptain} readOnly={readOnly} />;
}

function FilledSlot({ p, copy, captain, onRemove, onCaptain, readOnly }: { p: Player; copy: Copy; captain: boolean; onRemove: (id: number) => void; onCaptain: (p: Player) => void; readOnly: boolean }) {
  const t = useTrust(p.id);
  const lit = useClubLit(p.club);
  const club = copy.clubs[p.club]?.abbr ?? '?';
  const game = copy.games.find((g) => g.home === p.club || g.away === p.club);
  const early = game !== undefined && game.valid && lineupBeforeClose(game, copy.marketClose);
  const coach = isCoach(copy.positions, p.position);
  const x = String(CAPTAIN_MULTIPLIER).replace('.', ',');
  const starts = useStarts();
  const swap = readOnly ? null : starts.swap(p);
  const present = usePresent();
  return (
    <div className={`slot${t.level ? ` trust--${t.level}` : ''}${captain ? ' slot--captain' : ''}${lit ? ' card--lit' : ''}`} data-testid="slot" data-player={p.id}>
      <button type="button" className="slot__player" disabled={readOnly} title={readOnly ? p.name : `Clique para tirar ${p.name} do time.`} aria-label={readOnly ? p.name : `Tirar ${p.name} do time`} onClick={() => onRemove(p.id)}>
        <span className="slot__name">{p.name}</span>
        <span className="slot__meta">{club} · C$ {num2(p.price)}</span>
      </button>
      <span className="slot__tags">
        {t.level && <span className={`slot__trust trust-word--${t.level}`} title="Quanto você confia nele.">{TRUST_WORD[t.level]}</span>}
        <NotStartingFlag p={p} compact />
        {early && !starts.flagged(p) && <span className="slot__early" title="O jogo dele começa até 1 hora depois do mercado fechar. Você vê se ele joga antes de fechar o time." data-testid="slot-early">Escalação antes</span>}
      </span>
      {swap && (
        <button type="button" className="slot__swap" data-testid="swap" title={`${swap.name} é o próximo da sua lista de ${copy.positions[p.position]?.name ?? ''}. Clique para ele entrar no lugar de ${p.name}.`} onClick={() => starts.accept(p, swap)}>
          Trocar por {swap.name}
        </button>
      )}
      {!coach && present && captain && <span className="slot__captain slot__captain--on" data-testid="captain-mark" title={`O capitão ganha ${x} vezes os pontos dele.`}>C</span>}
      {!coach && !present && (
        <button
          type="button"
          className={`slot__captain${captain ? ' slot__captain--on' : ''}`}
          data-testid="captain"
          disabled={readOnly}
          aria-pressed={captain}
          aria-label={captain ? `${p.name} é o capitão. Clique para tirar.` : `Fazer ${p.name} capitão`}
          title={`O capitão ganha ${x} vezes os pontos dele. Só um jogador pode ser capitão.`}
          onClick={() => onCaptain(p)}
        >
          C
        </button>
      )}
    </div>
  );
}
