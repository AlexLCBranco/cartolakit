// CT-9: the note on a card (opened with its button, sliding open so the cards below move down and nothing is
// covered), the board's notes switch, and the notepad. The field is typed in on the card, no pop-up, saved by itself.
import type { KeyboardEvent, PointerEvent } from 'react';
import { usePresent } from './present';
import { hasText, SLOT_HELP, SLOT_WORD, SLOTS, useNote, useNotesView, type NotesStore, type Slot } from './notes';

// Typing and selecting text in a note must never start a card drag (the card listens for both).
const keep = (e: PointerEvent | KeyboardEvent) => e.stopPropagation();

export function NoteField({ store, id, slot, label, autoFocus = false, readOnly = false }: { store: NotesStore; id: string; slot: Slot; label: string; autoFocus?: boolean; readOnly?: boolean }) {
  const note = useNote(store, id);
  return (
    <textarea
      className="note-field"
      data-testid="note-text"
      data-slot={slot}
      aria-label={`Nota (${SLOT_WORD[slot]}): ${label}`}
      placeholder={readOnly ? 'Sem nota.' : `Escreva aqui (${SLOT_WORD[slot].toLowerCase()}). Fica salvo sozinho.`}
      readOnly={readOnly}
      title={readOnly ? 'O mercado fechou: a nota de antes da rodada ficou guardada como estava.' : undefined}
      spellCheck={false}
      autoFocus={autoFocus}
      value={note[slot]}
      onChange={(e) => !readOnly && store.set(id, { [slot]: e.target.value })}
      onBlur={() => store.flush()}
      onPointerDown={keep}
      onKeyDown={(e) => {
        keep(e);
        if (e.key === 'Escape') e.currentTarget.blur();
      }}
    />
  );
}

/** The card's note button: ✎, lit when the player has a note in any slot. */
export function NoteButton({ id, name }: { id: number; name: string }) {
  const view = useNotesView();
  const note = useNote(view.store, String(id));
  const open = view.isOpen(id);
  const has = hasText(note);
  // CT-24: while presenting, notes show or hide only with the board's switch.
  const present = usePresent();
  if (present) return null;
  return (
    <button
      type="button"
      className={`note-button${has ? ' note-button--has' : ''}`}
      data-testid="note-button"
      data-has={has ? 'true' : 'false'}
      aria-expanded={open}
      aria-label={`${open ? 'Fechar' : 'Abrir'} a nota de ${name}${has ? ' (tem nota)' : ''}`}
      title={has ? 'Este jogador tem nota. Clique para ver.' : 'Escrever uma nota sobre ele.'}
      onPointerDown={keep}
      onClick={() => view.toggle(id)}
    >
      ✎
    </button>
  );
}

/** The note itself, under the card's numbers: it slides open (the cards below move down) and closes the same way. */
export function NoteArea({ id, name }: { id: number; name: string }) {
  const view = useNotesView();
  const open = view.isOpen(id);
  return (
    <div className={`note-area${open ? ' note-area--open' : ''}`} data-testid="note-area" aria-hidden={!open}>
      <div className="note-area__inner">
        {open && (
          <>
            <span className="note-area__slot" title={SLOT_HELP[view.slot]}>{SLOT_WORD[view.slot]}</span>
            <NoteField store={view.store} id={String(id)} slot={view.slot} label={name} readOnly={view.locked(view.slot)} />
          </>
        )}
      </div>
    </div>
  );
}

/** The board's switch: show or hide every note, and which slot shows (it follows the round unless picked). */
export function NotesSwitch({ slot, auto, onSlot, onAuto, onAll }: { slot: Slot; auto: boolean; onSlot: (s: Slot) => void; onAuto: () => void; onAll: (open: boolean) => void }) {
  return (
    <div className="notes-switch" role="group" aria-label="Notas">
      <span className="notes-switch__label">Notas:</span>
      <button type="button" onClick={() => onAll(true)} title="Abrir a nota de todos os jogadores">Mostrar todas</button>
      <button type="button" onClick={() => onAll(false)} title="Fechar a nota de todos os jogadores">Esconder todas</button>
      <span className="segmented" role="radiogroup" aria-label="Qual nota mostrar">
        {SLOTS.map((s) => (
          <button key={s} type="button" role="radio" aria-checked={slot === s} className={slot === s ? 'on' : ''} title={SLOT_HELP[s]} onClick={() => onSlot(s)}>
            {SLOT_WORD[s]}
          </button>
        ))}
      </span>
      {auto ? (
        <span className="notes-switch__auto" data-testid="slot-auto" title="A nota mostrada muda sozinha: antes, durante e depois da rodada.">segue a rodada</span>
      ) : (
        <button type="button" className="link" data-testid="slot-follow" onClick={onAuto} title="Voltar a mostrar a nota da fase da rodada">Seguir a rodada</button>
      )}
    </div>
  );
}

/** The notepad: notes to yourself, with the same three slots. Private: never part of a shared link (CT-23). */
export function Notepad({ store, slot }: { store: NotesStore; slot: Slot }) {
  return (
    <section className="notepad" aria-label="Suas anotações">
      <div className="notepad__head">
        <h2>Suas anotações</h2>
        <span className="note-area__slot" title={SLOT_HELP[slot]}>{SLOT_WORD[slot]}</span>
      </div>
      <p className="notepad__help">Só você vê estas notas.</p>
      <NoteField store={store} id="notepad" slot={slot} label="suas anotações" />
    </section>
  );
}
