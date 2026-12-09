// CT-6: the six power rankings side by side. Drag a card to rerank it (its number follows), or down into the
// position's notable players (CT-7) and back. A line splits the starters (as many as the formation uses) from the
// rest; the first card under it is the next out, "próximo a entrar". Drag and drop: @dnd-kit, the library and
// pattern boardkit uses (DATA.md): cross-list moves in onDragOver, the drop is saved once, on onDragEnd.
import { memo, useState, type ReactNode } from 'react';
import {
  closestCorners, DndContext, pointerWithin, DragOverlay, KeyboardSensor, PointerSensor, useDroppable, useSensor, useSensors,
  type Announcements, type CollisionDetection, type DragEndEvent, type DragOverEvent, type DragStartEvent, type UniqueIdentifier,
} from '@dnd-kit/core';
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { Copy, Player } from './data/copy';
import { useClubLit } from './highlight';
import type { Lists } from './lists';
import { nextGame, num2 } from './players';
import { movePlayer, removePlayer, startersIn, startWithSuggested, suggested, type Formation, type ListKind } from './ranking-rules';

interface Props {
  copy: Copy;
  lists: Lists;
  onChange: (f: (l: Lists) => Lists) => void;
  formation: Formation | null;
  onOpenBrowser: (position: number) => void;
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
const instructions = { draggable: 'Para pegar um jogador, aperte espaço ou Enter. Use as setas para mudar de lugar. Aperte espaço ou Enter de novo para soltar, ou Esc para desistir.' };

export function Rankings({ copy, lists, onChange, formation, onOpenBrowser }: Props) {
  const positions = Object.entries(copy.positions).sort(([a], [b]) => Number(a) - Number(b));
  const byId = new Map(copy.players.map((p) => [p.id, p]));
  // While a card is dragged, the lists as they would be if it were dropped here; saved once, on drop.
  const [moving, setMoving] = useState<{ id: number; lists: Lists } | null>(null);
  const shown = moving?.lists ?? lists;
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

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

  return (
    <DndContext accessibility={{ announcements: announcements(copy), screenReaderInstructions: instructions }} sensors={sensors} collisionDetection={collision} onDragStart={onDragStart} onDragOver={onDragOver} onDragEnd={onDragEnd} onDragCancel={() => setMoving(null)}>
      <div className="ranking-columns">
        {positions.map(([id, pos]) => {
          const position = Number(id);
          const ranked = (shown.ranked[id] ?? []).map((x) => byId.get(x)).filter((p): p is Player => p !== undefined);
          const watch = (shown.watch[id] ?? []).map((x) => byId.get(x)).filter((p): p is Player => p !== undefined);
          const starters = startersIn(formation, pos.abbr);
          return (
            <section key={id} className="ranking-column" aria-label={pos.name}>
              <div className="ranking-column__head">
                <h3>{pos.name}</h3>
                <button type="button" className="add" title={`Abrir todos os jogadores, mostrando só: ${pos.name}`} onClick={() => onOpenBrowser(position)}>
                  + Jogadores
                </button>
              </div>
              <DropList id={containerId('ranked', id)} ids={ranked.map((p) => p.id)} className="rank-list" testId="ranked-list" label={`Sua lista de ${pos.name}`}>
                {ranked.map((p, i) => (
                  <RankItem key={p.id} index={i} starters={starters} formation={formation} count={ranked.length}>
                    <SortableCard p={p} copy={copy} number={i + 1} nextOut={starters !== null && i === starters} onRemove={() => onChange((l) => removePlayer(l, position, p.id))} />
                  </RankItem>
                ))}
                {ranked.length === 0 && (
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
                {watch.map((p) => <SortableWatch key={p.id} p={p} />)}
                {watch.length === 0 && <p className="placeholder">Ninguém aqui ainda. Use a estrela ☆ ou arraste um jogador para cá.</p>}
              </DropList>
            </section>
          );
        })}
      </div>
      <DragOverlay className="drag-overlay">{dragged ? <div className="card card--overlay"><span className="card__name">{dragged.name}</span></div> : null}</DragOverlay>
    </DndContext>
  );
}

function DropList({ id, ids, className, testId, label, children }: { id: string; ids: number[]; className: string; testId: string; label: string; children: ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id });
  return (
    <SortableContext id={id} items={ids} strategy={verticalListSortingStrategy}>
      <ol ref={setNodeRef} className={`${className}${isOver ? ' drop--over' : ''}`} data-testid={testId} aria-label={label}>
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

function useSortableItem(id: number) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  return { ref: setNodeRef, style: { transform: CSS.Transform.toString(transform), transition }, props: { ...attributes, ...listeners }, isDragging };
}

const SortableCard = memo(function SortableCard({ p, copy, number, nextOut, onRemove }: { p: Player; copy: Copy; number: number; nextOut: boolean; onRemove: () => void }) {
  const s = useSortableItem(p.id);
  const lit = useClubLit(p.club);
  const g = nextGame(copy, p.club);
  const opp = g ? copy.clubs[g.opponent]?.abbr ?? '?' : '';
  return (
    <li
      ref={s.ref}
      style={s.style}
      className={`card${s.isDragging ? ' card--dragging' : ''}${nextOut ? ' card--next' : ''}${lit ? ' card--lit' : ''}`}
      data-testid="rank-card"
      data-player={p.id}
      aria-label={`${number}º ${p.name}`}
      {...s.props}
    >
      <div className="card__top">
        <span className="card__num" data-testid="rank-number">{number}</span>
        <span className="card__name">{p.name}</span>
        <span className="card__club">{copy.clubs[p.club]?.abbr ?? '?'}</span>
        <button type="button" className="card__remove" aria-label={`Tirar ${p.name} da lista`} title="Tirar da lista" onPointerDown={(e) => e.stopPropagation()} onClick={onRemove}>×</button>
      </div>
      {nextOut && <span className="card__next" data-testid="next-out" title="O primeiro da lista que ficou fora do time: é quem entra se um titular sair.">Próximo a entrar</span>}
      <dl className="card__stats">
        <div><dt title="Quanto custa, em cartoletas (C$)">C$</dt><dd>{num2(p.price)}</dd></div>
        <div><dt title="Quantos pontos ele fez por jogo, em média">Média</dt><dd>{num2(p.average)}</dd></div>
        <div><dt title="Em quantos jogos ele entrou">Jogos</dt><dd>{p.games}</dd></div>
        <div><dt title="Quantos pontos ele fez no último jogo">Última</dt><dd>{num2(p.lastScore)}</dd></div>
      </dl>
      <div className="card__game">
        {g ? (
          <>
            {g.home ? 'Em casa' : 'Fora'}, contra {opp}{g.opponentPos === null ? '' : ` (${g.opponentPos}º)`}
            {!g.valid && <span className="muted"> · não conta</span>}
          </>
        ) : (
          <span className="muted">sem jogo</span>
        )}
        <span className="card__status">{copy.statuses[p.status] ?? '?'}</span>
      </div>
    </li>
  );
});

const SortableWatch = memo(function SortableWatch({ p }: { p: Player }) {
  const s = useSortableItem(p.id);
  return (
    <li ref={s.ref} style={s.style} className={`watch-card${s.isDragging ? ' card--dragging' : ''}`} data-testid="watch-card" data-player={p.id} {...s.props}>
      ★ {p.name}
    </li>
  );
});
