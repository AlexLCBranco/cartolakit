// CT-12: "Reserva de luxo", the seventh list beside the six. Any position, each card with its position tag; a filter
// shows one position at a time. The RL button on any player card adds him; he stays in his position's list too, the
// same player, so the same note and trust mark. Each card says whether the current team lets him be the luxury reserve,
// whom he could replace and which reserve he would push off the bench.
import { createContext, useContext, useState } from 'react';
import { closestCenter, DndContext, type Announcements, KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { Copy, Player } from './data/copy';
import type { Lists } from './lists';
import { luxuryList, luxuryStatus, moveLuxury, toggleLuxury, type LuxuryStatus } from './luxury';
import { BENCH_RULES } from './bench';
import { NoteArea, NoteButton } from './NoteBox';
import { num2 } from './players';
import { usePresent } from './present';
import { formationById } from './ranking-rules';
import { TrustTag } from './Rankings';
import { isCoach, type Team } from './team';
import { useTrust } from './trust';

/** What the cards of the six lists need for their RL button. */
export const LuxuryContext = createContext<{ has: (id: number) => boolean; toggle: (id: number) => void; readOnly: boolean }>({ has: () => false, toggle: () => {}, readOnly: true });

/** The RL button on a card of the six lists. No button for a coach when the rules have no reserve coach. */
export function RlButton({ p, copy }: { p: Player; copy: Copy }) {
  const { has, toggle, readOnly } = useContext(LuxuryContext);
  const present = usePresent();
  if (present || readOnly || (!BENCH_RULES.coachReserve && isCoach(copy.positions, p.position))) return null;
  const on = has(p.id);
  return (
    <button
      type="button"
      className={`rl-button${on ? ' rl-button--on' : ''}`}
      data-testid="rl-button"
      aria-pressed={on}
      title={on ? `${p.name} está na sua lista de reserva de luxo. Clique para tirar.` : `Põe ${p.name} na sua lista de reserva de luxo. Ele continua nesta lista também.`}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={() => toggle(p.id)}
    >
      {on ? 'RL ✓' : 'RL'}
    </button>
  );
}

// What a screen reader hears while dragging in this list (dnd-kit's own words are English).
const announcements = (copy: Copy): Announcements => {
  const nameOf = (id: string | number) => copy.players.find((p) => p.id === Number(id))?.name ?? 'o jogador';
  return {
    onDragStart: ({ active }) => `Você pegou ${nameOf(active.id)}.`,
    onDragOver: ({ active }) => `${nameOf(active.id)} está mudando de lugar.`,
    onDragEnd: ({ active }) => `Você soltou ${nameOf(active.id)}.`,
    onDragCancel: ({ active }) => `Você desistiu. ${nameOf(active.id)} voltou para o lugar.`,
  };
};
const instructions = { draggable: 'Para pegar um jogador, aperte espaço ou Enter. Use as setas para mudar de lugar. Aperte espaço ou Enter de novo para soltar, ou Esc para desistir.' };

interface Props {
  copy: Copy;
  lists: Lists;
  team: Team;
  onChange: (f: (l: Lists) => Lists) => void;
  readOnly?: boolean;
}

export function LuxuryColumn({ copy, lists, team, onChange, readOnly: frozen = false }: Props) {
  // CT-24: while presenting, nothing moves and the filter is hidden (the whole list shows).
  const present = usePresent();
  const readOnly = frozen || present;
  const [picked, setOnly] = useState<number | null>(null);
  const only = present ? null : picked;
  const byId = new Map(copy.players.map((p) => [p.id, p]));
  const all = luxuryList(lists).map((id) => byId.get(id)).filter((p): p is Player => p !== undefined);
  const shown = only === null ? all : all.filter((p) => p.position === only);
  const pointer = useSensor(PointerSensor, { activationConstraint: { distance: 5 } });
  const keyboard = useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates });
  const sensors = useSensors(pointer, keyboard);
  const none = useSensors();
  const onDragEnd = (e: DragEndEvent) => {
    if (!e.over || e.over.id === e.active.id) return;
    const to = luxuryList(lists).indexOf(Number(e.over.id));
    if (to >= 0) onChange((l) => moveLuxury(l, Number(e.active.id), to));
  };
  const positions = Object.entries(copy.positions)
    .filter(([, pos]) => BENCH_RULES.coachReserve || pos.abbr !== 'tec')
    .sort(([a], [b]) => Number(a) - Number(b));
  return (
    <section className="ranking-column luxury-column" aria-label="Reserva de luxo" data-testid="luxury-column">
      <div className="ranking-column__head">
        <h3 title="Reserva de luxo: se ele fizer mais pontos que o titular da posição dele que fez menos, ele entra no lugar.">Reserva de luxo</h3>
      </div>
      {!present && <label className="luxury-column__filter">
        <span>Mostrar</span>
        <select value={only ?? ''} onChange={(e) => setOnly(e.target.value === '' ? null : Number(e.target.value))} aria-label="Mostrar só uma posição">
          <option value="">Todas as posições</option>
          {positions.map(([id, pos]) => <option key={id} value={id}>{pos.name}</option>)}
        </select>
      </label>}
      <DndContext accessibility={{ announcements: announcements(copy), screenReaderInstructions: instructions }} sensors={readOnly ? none : sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={shown.map((p) => p.id)} strategy={verticalListSortingStrategy}>
          <ol className="rank-list luxury-list" data-testid="luxury-list" aria-label="Sua lista de reserva de luxo">
            {shown.map((p) => (
              <LuxuryCard key={p.id} p={p} number={all.indexOf(p) + 1} copy={copy} team={team} status={luxuryStatus(p, team, copy, byId)} readOnly={readOnly} onRemove={() => onChange((l) => toggleLuxury(l, p.id))} />
            ))}
          </ol>
        </SortableContext>
      </DndContext>
      {all.length === 0 && <p className="placeholder">Ninguém aqui ainda. Aperte “RL” no jogador de qualquer lista para pôr ele aqui.</p>}
      {all.length > 0 && shown.length === 0 && <p className="placeholder">Ninguém desta posição na lista.</p>}
    </section>
  );
}

function LuxuryCard({ p, number, copy, team, status, readOnly, onRemove }: { p: Player; number: number; copy: Copy; team: Team; status: LuxuryStatus; readOnly: boolean; onRemove: () => void }) {
  const t = useTrust(p.id);
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: p.id, disabled: readOnly });
  const present = usePresent();
  const posName = copy.positions[p.position]?.name ?? '';
  const names = (ps: Player[]) => ps.map((s) => s.name).join(', ');
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`card luxury-card${t.level ? ` trust--${t.level}` : ''}${isDragging ? ' card--dragging' : ''}${status.usable ? ' luxury-card--usable' : ' luxury-card--blocked'}`}
      data-testid="luxury-card"
      data-player={p.id}
      data-usable={status.usable ? 'true' : 'false'}
      aria-label={`${number}º ${p.name}, ${posName}`}
      {...attributes}
      {...listeners}
    >
      <div className="card__top">
        <span className="card__num">{number}</span>
        <span className="card__name">{p.name}</span>
        <span className="luxury-card__pos" data-testid="position-tag">{copy.positions[p.position]?.abbr.toUpperCase()}</span>
        <NoteButton id={p.id} name={p.name} />
        {!present && !readOnly && <button type="button" className="card__remove" aria-label={`Tirar ${p.name} da lista de reserva de luxo`} title="Tirar desta lista (ele continua na lista da posição dele)" onPointerDown={(e) => e.stopPropagation()} onClick={onRemove}>×</button>}
      </div>
      <div className="card__tags">
        <TrustTag level={t.level} onCycle={t.cycle} />
        <span className="luxury-card__meta">{copy.clubs[p.club]?.abbr ?? '?'} · C$ {num2(p.price)}</span>
      </div>
      <p className="luxury-card__status" data-testid="luxury-status">{statusText(p, status, posName, team)}</p>
      {status.starters.length > 0 && (status.usable || status.why !== 'starter') && (
        <p className="luxury-card__line" data-testid="luxury-starters">Entra no lugar de quem fizer menos pontos entre: {names(status.starters)}.</p>
      )}
      {status.pushesOff && <p className="luxury-card__line" data-testid="luxury-pushes">Tira do banco: {status.pushesOff.name}.</p>}
      <NoteArea id={p.id} name={p.name} />
    </li>
  );
}

function statusText(p: Player, s: LuxuryStatus, posName: string, team: Team): string {
  if (s.usable) return 'Pode ser o reserva de luxo.';
  switch (s.why) {
    case 'starter': return 'Não pode: ele já é titular no seu time.';
    case 'no-place': return `Não pode: o ${formationById(team.formation)?.name ?? ''} não tem ${posName}, então não tem banco para ele.`;
    case 'no-starters': return `Ainda não dá para saber: ponha os titulares de ${posName} no campo.`;
    case 'price': return `Não pode: custa C$ ${num2(p.price)}, ${s.problem.samePriceAllowed ? 'mais' : 'o mesmo ou mais'} que ${s.problem.cheapest.name} (C$ ${num2(s.problem.cheapest.price)}), o titular mais barato de ${posName}.`;
  }
}
