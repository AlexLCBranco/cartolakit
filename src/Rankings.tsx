// CT-6: the six power rankings side by side. Drag a card to rerank it (its number follows), or down into the
// position's notable players (CT-7) and back. A line splits the starters (as many as the formation uses) from the
// rest; the first card under it is the next out, "próximo a entrar". Drag and drop: @dnd-kit, the library and
// pattern boardkit uses (DATA.md): cross-list moves in onDragOver, the drop is saved once, on onDragEnd.
import { memo, useCallback, useState, type KeyboardEvent, type ReactNode } from 'react';
import {
  closestCorners, DndContext, pointerWithin, DragOverlay, KeyboardSensor, PointerSensor, useDndMonitor, useDroppable, useSensor, useSensors,
  type Announcements, type CollisionDetection, type DragEndEvent, type DragOverEvent, type DragStartEvent, type UniqueIdentifier,
} from '@dnd-kit/core';
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { Copy, Player } from './data/copy';
import { useClubLit } from './highlight';
import type { Lists } from './lists';
import { hasText, useNote, useNotesView } from './notes';
import { NoteArea, NoteButton } from './NoteBox';
import { TRUST_HELP, TRUST_WORD, useTrust, type Trust } from './trust';
import { nextGame, num2 } from './players';
import { useInTeam } from './Pitch';
import { CoachLine } from './Coach';
import { isCoach } from './team';
import { NotStartingFlag } from './Lineups';
import { usePresent } from './present';
import { RlButton } from './LuxuryList';
import { probableStatus, movePlayer, removePlayer, startersIn, startWithSuggested, suggested, type Formation, type ListKind } from './ranking-rules';

interface Props {
  copy: Copy;
  lists: Lists;
  onChange: (f: (l: Lists) => Lists) => void;
  formation: Formation | null;
  onOpenBrowser: (position: number) => void;
  /** CT-18: the round is frozen: nothing can be dragged, added or taken off. */
  readOnly?: boolean;
  /** CT-12: the luxury reserve list, the seventh column. */
  extraColumn?: ReactNode;
}

const containerId = (kind: ListKind, position: string | number) => `${kind}:${position}`;
const parseContainer = (id: UniqueIdentifier): { kind: ListKind; position: number } | null => {
  const m = /^(ranked|watch):(\d+)$/.exec(String(id));
  return m ? { kind: m[1] as ListKind, position: Number(m[2]) } : null;
};

/** The list or card under the pointer (a card wins over its list); with no pointer (keyboard), the closest one. */
const collision: CollisionDetection = (args) => {
  const hits = pointerWithin(args);
  // The list first: a card scrolled out of its list's view is still laid out (hidden) under the pointer.
  const list = hits.find((h) => parseContainer(h.id));
  if (!list) return hits.length > 0 ? hits : closestCorners(args);
  const cards = hits.filter((h) => h.data?.droppableContainer?.data.current?.sortable?.containerId === list.id);
  return cards.length > 0 ? cards : [list];
};

// What a screen reader hears while dragging (dnd-kit's own words are English).
const nameOf = (copy: Copy, id: UniqueIdentifier) => copy.players.find((p) => p.id === Number(id))?.name ?? 'o jogador';
const announcements = (copy: Copy): Announcements => ({
  onDragStart: ({ active }) => `Você pegou ${nameOf(copy, active.id)}.`,
  onDragOver: ({ active, over }) => (over ? `${nameOf(copy, active.id)} está sobre outro lugar da lista.` : `${nameOf(copy, active.id)} está fora das listas.`),
  onDragEnd: ({ active, over }) => (over ? `Você soltou ${nameOf(copy, active.id)}.` : `${nameOf(copy, active.id)} voltou para o lugar.`),
  onDragCancel: ({ active }) => `Você desistiu. ${nameOf(copy, active.id)} voltou para o lugar.`,
});
// CT-10: a click on a card puts the player on the pitch (or takes him off). A drag ends with a click on the card it
// started from: that click is not a pick.
let dragEndedAt = 0;
const markDragEnd = () => { dragEndedAt = Date.now(); };
function useTeamClick(p: Player) {
  const { inTeam, toggle } = useInTeam(p.id);
  const onClick = (e: { target: EventTarget; currentTarget: HTMLElement }) => {
    const hit = (e.target as HTMLElement).closest('button, input, textarea, select, a');
    if ((hit && e.currentTarget.contains(hit)) || Date.now() - dragEndedAt < 300) return;
    toggle(p);
  };
  return { inTeam, onClick, toggle: () => toggle(p) };
}

const instructions = { draggable: 'Para pegar um jogador, aperte espaço ou Enter. Use as setas para mudar de lugar. Aperte espaço ou Enter de novo para soltar, ou Esc para desistir.' };

export function Rankings({ copy, lists, onChange, formation, onOpenBrowser, readOnly = false, extraColumn }: Props) {
  const positions = Object.entries(copy.positions).sort(([a], [b]) => Number(a) - Number(b));
  const byId = new Map(copy.players.map((p) => [p.id, p]));
  // While a card is dragged, the lists as they would be if it were dropped here; saved once, on drop.
  const [moving, setMoving] = useState<{ id: number; lists: Lists } | null>(null);
  const shown = moving?.lists ?? lists;
  const pointer = useSensor(PointerSensor, { activationConstraint: { distance: 5 } });
  const keyboard = useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates });
  const all = useSensors(pointer, keyboard);
  const none = useSensors();
  const sensors = readOnly ? none : all;

  /** The list a card or a list id points at, in the lists on show. */
  const locate = (l: Lists, id: UniqueIdentifier): { kind: ListKind; position: number; index: number } | null => {
    const c = parseContainer(id);
    if (c) return { ...c, index: (l[c.kind][c.position] ?? []).length };
    const p = byId.get(Number(id));
    if (!p) return null;
    for (const kind of ['ranked', 'watch'] as const) {
      const index = (l[kind][p.position] ?? []).indexOf(p.id);
      if (index >= 0) return { kind, position: p.position, index };
    }
    return null;
  };

  const onDragStart = (e: DragStartEvent) => setMoving({ id: Number(e.active.id), lists });
  const onDragOver = (e: DragOverEvent) => {
    if (!moving || !e.over) return;
    const from = locate(moving.lists, e.active.id);
    const to = locate(moving.lists, e.over.id);
    if (!from || !to || to.position !== from.position || to.kind === from.kind) return;
    setMoving({ ...moving, lists: movePlayer(moving.lists, from.position, moving.id, to.kind, to.index) });
  };
  const onDragEnd = (e: DragEndEvent) => {
    markDragEnd();
    if (!moving) return;
    let next = moving.lists;
    const from = locate(next, e.active.id);
    const to = e.over ? locate(next, e.over.id) : null;
    if (from && to && to.position === from.position && to.kind === from.kind && to.index !== from.index) {
      next = movePlayer(next, from.position, moving.id, to.kind, to.index);
    }
    setMoving(null);
    if (next !== lists) onChange(() => next);
  };
  const dragged = moving ? byId.get(moving.id) : undefined;
  const [peek, setPeek] = useState<{ p: Player; at: DOMRect } | null>(null);
  const onPeek = useCallback((p: Player | null, el?: HTMLElement) => setPeek(p && el ? { p, at: el.getBoundingClientRect() } : null), []);

  return (
    <DndContext accessibility={{ announcements: announcements(copy), screenReaderInstructions: instructions }} sensors={sensors} collisionDetection={collision} onDragStart={onDragStart} onDragOver={onDragOver} onDragEnd={onDragEnd} onDragCancel={() => { markDragEnd(); setMoving(null); }}>
      <div className={`ranking-columns${extraColumn ? ' ranking-columns--seven' : ''}`}>
        {positions.map(([id, pos]) => {
          const position = Number(id);
          const ranked = (shown.ranked[id] ?? []).map((x) => byId.get(x)).filter((p): p is Player => p !== undefined);
          const watch = (shown.watch[id] ?? []).map((x) => byId.get(x)).filter((p): p is Player => p !== undefined);
          const starters = startersIn(formation, pos.abbr);
          return (
            <section key={id} className="ranking-column" aria-label={pos.name}>
              <div className="ranking-column__head">
                <h3>{pos.name}</h3>
                {!readOnly && <button type="button" className="add" title={`Abrir todos os jogadores, mostrando só: ${pos.name}`} onClick={() => onOpenBrowser(position)}>
                  + Jogadores
                </button>}
              </div>
              <DropList id={containerId('ranked', id)} ids={ranked.map((p) => p.id)} className="rank-list" testId="ranked-list" label={`Sua lista de ${pos.name}`}>
                {ranked.map((p, i) => (
                  <RankItem key={p.id} index={i} starters={starters} formation={formation} count={ranked.length}>
                    <SortableCard p={p} copy={copy} number={i + 1} nextOut={starters !== null && i === starters} onRemove={() => onChange((l) => removePlayer(l, position, p.id))} />
                  </RankItem>
                ))}
                {ranked.length === 0 && !readOnly && (
                  <div className="rank-empty">
                    <p className="placeholder">Sua lista está vazia. Arraste jogadores para cá ou use o botão.</p>
                    <button
                      type="button"
                      title={`Põe na lista os 10 jogadores de ${pos.name} com a maior média entre os que devem jogar (situação “Provável”). Depois é só arrastar para mudar a ordem.`}
                      onClick={() => onChange((l) => startWithSuggested(l, position, suggested(copy, position)))}
                    >
                      Começar com 10 sugeridos
                    </button>
                  </div>
                )}
                {ranked.length > 0 && starters !== null && ranked.length <= starters && <StartersLine formation={formation} starters={starters} missing={starters - ranked.length} />}
              </DropList>
              <h4 title="Jogadores que você quer acompanhar. Arraste um para cima para pôr na lista.">Notáveis</h4>
              <DropList id={containerId('watch', id)} ids={watch.map((p) => p.id)} className="watch-list" testId="watch-list" label={`Notáveis de ${pos.name}`}>
                {watch.map((p) => <SortableWatch key={p.id} p={p} copy={copy} onPeek={onPeek} onRemove={() => onChange((l) => removePlayer(l, position, p.id))} />)}
                {watch.length === 0 && <p className="placeholder">Ninguém aqui ainda. Use a estrela ☆ ou arraste um jogador para cá.</p>}
              </DropList>
            </section>
          );
        })}
        {extraColumn}
      </div>
      {peek && !moving && <Peek p={peek.p} at={peek.at} copy={copy} />}
      <DragOverlay className="drag-overlay">{dragged ? <div className="card card--overlay"><span className="card__name">{dragged.name}</span></div> : null}</DragOverlay>
    </DndContext>
  );
}

function DropList({ id, ids, className, testId, label, children }: { id: string; ids: number[]; className: string; testId: string; label: string; children: ReactNode }) {
  const { setNodeRef, isOver, node } = useDroppable({ id });
  // While a card is dragged, the list keeps its height: a list that loses its card must not shrink and move the
  // other list under the pointer.
  const [frozen, setFrozen] = useState<number | null>(null);
  useDndMonitor({
    onDragStart: () => setFrozen(node.current?.offsetHeight ?? null),
    onDragEnd: () => setFrozen(null),
    onDragCancel: () => setFrozen(null),
  });
  return (
    <SortableContext id={id} items={ids} strategy={verticalListSortingStrategy}>
      <ol ref={setNodeRef} style={frozen === null ? undefined : { minHeight: frozen }} className={`${className}${isOver ? ' drop--over' : ''}`} data-testid={testId} aria-label={label}>
        {children}
      </ol>
    </SortableContext>
  );
}

/** A ranked card, with the starters' line drawn above it when it is the first card under the line. */
function RankItem({ index, starters, formation, count, children }: { index: number; starters: number | null; formation: Formation | null; count: number; children: ReactNode }) {
  return (
    <>
      {starters !== null && index === starters && count > starters && <StartersLine formation={formation} starters={starters} missing={0} />}
      {children}
    </>
  );
}

function StartersLine({ formation, starters, missing }: { formation: Formation | null; starters: number; missing: number }) {
  const text = starters === 0 ? `No ${formation?.name} não tem titular nesta posição` : starters === 1 ? `Acima: o titular no ${formation?.name}` : `Acima: os ${starters} titulares no ${formation?.name}`;
  return (
    <li className="starters-line" data-testid="starters-line">
      <span>{text}</span>
      {missing > 0 && <span className="starters-line__missing">{missing === 1 ? 'Falta 1 titular' : `Faltam ${missing} titulares`}</span>}
    </li>
  );
}

/** A card that drags; the C key on it moves its trust level on (CT-8), the drag keys stay the library's. */
function useSortableItem(id: number, onTrustKey: () => void) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if ((e.key === 'c' || e.key === 'C') && !e.ctrlKey && !e.metaKey && !e.altKey && e.target === e.currentTarget) {
      e.preventDefault();
      onTrustKey();
      return;
    }
    listeners?.onKeyDown?.(e);
  };
  return { ref: setNodeRef, style: { transform: CSS.Transform.toString(transform), transition }, props: { ...attributes, ...listeners, onKeyDown }, isDragging };
}

/** CT-8: the trust word on a card; a click moves it on (none → alta → média → arriscado → none). */
export function TrustTag({ level, onCycle, compact = false }: { level: Trust | undefined; onCycle: () => void; compact?: boolean }) {
  const help = level ? TRUST_HELP[level] : 'Você ainda não disse quanto confia nele.';
  // CT-24: while presenting, the trust word is a plain label, and no word means no tag.
  const present = usePresent();
  if (present && !level) return null;
  if (present) return <span className={`trust-tag trust-tag--${level}${compact ? ' trust-tag--compact' : ''}`} data-testid="trust" data-level={level} title={help}>{TRUST_WORD[level!]}</span>;
  return (
    <button
      type="button"
      className={`trust-tag${level ? ` trust-tag--${level}` : ''}${compact ? ' trust-tag--compact' : ''}`}
      data-testid="trust"
      data-level={level ?? ''}
      title={`${help} Clique para mudar (ou aperte C com o jogador escolhido).`}
      aria-label={`Confiança: ${level ? TRUST_WORD[level] : 'nenhuma'}. Clique para mudar.`}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={onCycle}
    >
      {level ? TRUST_WORD[level] : compact ? '○' : 'Confiança?'}
    </button>
  );
}

/** The numbers of a browser row (CT-5): on a ranked card, and in the box that opens over a notable player (CT-7). */
export function PlayerNumbers({ p, copy }: { p: Player; copy: Copy }) {
  const g = nextGame(copy, p.club);
  const opp = g ? copy.clubs[g.opponent]?.abbr ?? '?' : '';
  const coach = isCoach(copy.positions, p.position);
  return (
    <>
      <dl className="card__stats">
        <div><dt title="Quanto custa, em cartoletas (C$)">C$</dt><dd>{num2(p.price)}</dd></div>
        <div><dt title="Quantos pontos ele fez por jogo, em média">Média</dt><dd>{num2(p.average)}</dd></div>
        <div><dt title="Em quantos jogos ele entrou">Jogos</dt><dd>{p.games}</dd></div>
        <div><dt title="Quantos pontos ele fez no último jogo">Última</dt><dd>{num2(p.lastScore)}</dd></div>
      </dl>
      {coach && <CoachLine p={p} copy={copy} />}
      <div className="card__game">
        {coach ? <span /> : g ? (
          <span>
            {g.home ? 'Em casa' : 'Fora'}, contra {opp}{g.opponentPos === null ? '' : ` (${g.opponentPos}º)`}
            {!g.valid && <span className="muted"> · não conta</span>}
          </span>
        ) : (
          <span className="muted">sem jogo</span>
        )}
        <span className="card__status">{copy.statuses[p.status] ?? '?'}</span>
      </div>
    </>
  );
}

const SortableCard = memo(function SortableCard({ p, copy, number, nextOut, onRemove }: { p: Player; copy: Copy; number: number; nextOut: boolean; onRemove: () => void }) {
  const t = useTrust(p.id);
  const s = useSortableItem(p.id, t.cycle);
  const lit = useClubLit(p.club);
  const team = useTeamClick(p);
  const present = usePresent();
  return (
    <li
      ref={s.ref}
      style={s.style}
      className={`card${t.level ? ` trust--${t.level}` : ''}${s.isDragging ? ' card--dragging' : ''}${nextOut ? ' card--next' : ''}${lit ? ' card--lit' : ''}${team.inTeam ? ' card--in-team' : ''}`}
      data-testid="rank-card"
      data-player={p.id}
      data-in-team={team.inTeam}
      aria-label={`${number}º ${p.name}${team.inTeam ? ', no seu time' : ''}`}
      onClick={team.onClick}
      {...s.props}
    >
      <div className="card__top">
        <span className="card__num" data-testid="rank-number">{number}</span>
        <span className="card__name">{p.name}</span>
        <span className="card__club">{copy.clubs[p.club]?.abbr ?? '?'}</span>
        <NoteButton id={p.id} name={p.name} />
        {!present && <button type="button" className="card__remove" aria-label={`Tirar ${p.name} da lista`} title="Tirar da lista" onPointerDown={(e) => e.stopPropagation()} onClick={onRemove}>×</button>}
      </div>
      <div className="card__tags">
        <TrustTag level={t.level} onCycle={t.cycle} />
        <TeamButton name={p.name} inTeam={team.inTeam} onToggle={team.toggle} />
        <RlButton p={p} copy={copy} />
        <NotStartingFlag p={p} />
        {nextOut && <span className="card__next" data-testid="next-out" title="O primeiro da lista que ficou fora do time: é quem entra se um titular sair.">Próximo a entrar</span>}
      </div>
      <PlayerNumbers p={p} copy={copy} />
      <NoteArea id={p.id} name={p.name} />
    </li>
  );
});

/** CT-10: the button that puts a ranked player on the pitch, or says he is there and takes him off. */
function TeamButton({ name, inTeam, onToggle }: { name: string; inTeam: boolean; onToggle: () => void }) {
  const present = usePresent();
  if (present) return null;
  return (
    <button
      type="button"
      className={`team-button${inTeam ? ' team-button--on' : ''}`}
      data-testid="team-button"
      aria-pressed={inTeam}
      title={inTeam ? `${name} está no seu time. Clique para tirar.` : `Põe ${name} no seu time, no primeiro lugar livre da posição dele.`}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={onToggle}
    >
      {inTeam ? 'No time ✓' : '+ Time'}
    </button>
  );
}

/** CT-7: a notable player in one short line (name, club, price, opponent), so many fit; pointing at it opens his numbers. */
const SortableWatch = memo(function SortableWatch({ p, copy, onPeek, onRemove }: { p: Player; copy: Copy; onPeek: (p: Player | null, el?: HTMLElement) => void; onRemove: () => void }) {
  const t = useTrust(p.id);
  const s = useSortableItem(p.id, t.cycle);
  const lit = useClubLit(p.club);
  const g = nextGame(copy, p.club);
  const opp = g ? copy.clubs[g.opponent]?.abbr ?? '?' : null;
  const peek = (e: { currentTarget: HTMLElement }) => onPeek(p, e.currentTarget);
  const view = useNotesView();
  // A note's ✎ stays in view on the line; with no note it shows on pointing, beside ○ and ×.
  const hasNote = hasText(useNote(view.store, String(p.id))) || view.isOpen(p.id);
  const team = useTeamClick(p);
  const present = usePresent();
  return (
    <li
      ref={s.ref}
      style={s.style}
      className={`watch-card${t.level ? ` trust--${t.level}` : ''}${s.isDragging ? ' card--dragging' : ''}${lit ? ' card--lit' : ''}${team.inTeam ? ' card--in-team' : ''}`}
      data-testid="watch-card"
      data-player={p.id}
      data-in-team={team.inTeam}
      title={team.inTeam ? 'Está no seu time. Clique para tirar.' : 'Clique para pôr no seu time.'}
      aria-label={`Notável: ${p.name}${team.inTeam ? ', no seu time' : ''}`}
      onClick={team.onClick}
      onPointerEnter={peek}
      onPointerLeave={() => onPeek(null)}
      onFocus={peek}
      onBlur={() => onPeek(null)}
      {...s.props}
    >
      <span className="watch-card__who">
        <span className="watch-card__name">{p.name}</span>
        {p.status !== probableStatus(copy) && <span className="watch-card__status" data-testid="watch-status" title="A situação dele no Cartola.">{copy.statuses[p.status] ?? '?'}</span>}
        <NotStartingFlag p={p} compact />
      </span>
      <span className="watch-card__club">{copy.clubs[p.club]?.abbr ?? '?'}</span>
      <span className="watch-card__price" title="Preço, em cartoletas">{num2(p.price)}</span>
      <span className="watch-card__opp" title={g ? `Joga ${g.home ? 'em casa' : 'fora'} contra ${opp}` : 'Sem jogo nesta rodada'}>{opp ? `× ${opp}` : '—'}</span>
      {!present && <span className="watch-card__actions">
        {!t.level && <TrustTag level={undefined} onCycle={t.cycle} compact />}
        {!hasNote && <NoteButton id={p.id} name={p.name} />}
        <RlButton p={p} copy={copy} />
        <button type="button" className="card__remove" aria-label={`Tirar ${p.name} dos notáveis`} title="Tirar dos notáveis" onPointerDown={(e) => e.stopPropagation()} onClick={onRemove}>×</button>
      </span>}
      {t.level && <TrustTag level={t.level} onCycle={t.cycle} compact />}
      {hasNote && <span className="watch-card__note"><NoteButton id={p.id} name={p.name} /></span>}
      <NoteArea id={p.id} name={p.name} />
    </li>
  );
});

/** The box with a notable player's full numbers, beside his line, while it is pointed at. */
function Peek({ p, at, copy }: { p: Player; at: DOMRect; copy: Copy }) {
  const width = 260;
  const left = at.right + 8 + width > window.innerWidth ? at.left - width - 8 : at.right + 8;
  return (
    <div className="card peek" role="tooltip" data-testid="peek" style={{ left, top: Math.min(at.top - 6, window.innerHeight - 130), width }}>
      <div className="card__top">
        <span className="card__name">{p.name}</span>
        <span className="card__club">{copy.clubs[p.club]?.abbr ?? '?'}</span>
      </div>
      <PlayerNumbers p={p} copy={copy} />
    </div>
  );
}
