// CT-18: past rounds. Each frozen round opens as an archive page, read-only, as it was when its market closed.
// The page has tabs, like the owner's old spreadsheet had: the round's result (CT-19), your lists next to what
// happened (CT-20) and the round's games (CT-21). The address is #rodadas/<season>-<round>, so a round can be
// bookmarked. Live and Post notes can still be written here; the Pre notes, the lists and the team cannot.
import { useEffect, useMemo, useState } from 'react';
import type { Copy } from './data/copy';
import { whenText } from './format';
import { createNotesStore, useNote, type NotesStore } from './notes';
import { loadRounds, notesKeyOf, pastRounds, saveRounds, type RoundBoard, type Rounds } from './rounds';

export const ARCHIVE_HASH = '#rodadas';
export const archiveHref = (key?: string) => (key ? `${ARCHIVE_HASH}/${key}` : ARCHIVE_HASH);
/** The round asked for in the address: "#rodadas/2026-38" → "2026-38"; "#rodadas" → null; any other address → undefined. */
export function archiveRoute(hash: string): string | null | undefined {
  if (hash === ARCHIVE_HASH || hash === `${ARCHIVE_HASH}/`) return null;
  const m = /^#rodadas\/(\d{4}-\d{1,2})$/.exec(hash);
  return m ? m[1]! : undefined;
}

export const roundTitle = (b: Pick<RoundBoard, 'season' | 'round'>) => `Rodada ${b.round} de ${b.season}`;

/** On the main screen, once its round is frozen. */
export function FrozenNotice({ board }: { board: RoundBoard }) {
  return (
    <p className="notice notice--frozen" role="status" data-testid="frozen-notice">
      O mercado da {roundTitle(board)} fechou{board.closeAt ? ` (${whenText(board.closeAt)})` : ''}. Suas listas, seu time, a confiança e as notas de antes ficaram guardados como estavam. Agora não dá mais para mudar. As notas de “Ao vivo” e “Depois” você ainda pode escrever.
    </p>
  );
}

export function PastRoundsButton({ count }: { count: number }) {
  if (count === 0) return null;
  return (
    <a className="button-link" href={archiveHref()} data-testid="past-rounds" title="Ver as rodadas que já fecharam, como elas ficaram guardadas.">
      Rodadas passadas ({count})
    </a>
  );
}

export function Archive({ copy, now, roundKey }: { copy: Copy; now: number; roundKey: string | null }) {
  const [rounds, setRounds] = useState<Rounds>(() => loadRounds(copy, now));
  const past = pastRounds(rounds, now);
  const board = roundKey ? past.find((b) => b.key === roundKey) : past[0];
  useEffect(() => {
    document.title = board ? `${roundTitle(board)} · Rodadas passadas` : 'Rodadas passadas';
  }, [board]);
  const change = (next: Rounds) => {
    setRounds(next);
    saveRounds(next);
  };
  return (
    <div className="archive">
      <header className="archive__bar">
        <a className="button-link" href="#" data-testid="back-to-board">← Voltar para o planejamento</a>
        <h1>Rodadas passadas</h1>
      </header>
      {past.length === 0 ? (
        <p className="placeholder archive__empty">Nenhuma rodada fechou ainda. Quando o mercado fechar, a rodada fica guardada aqui.</p>
      ) : (
        <div className="archive__body">
          <nav className="archive__rounds" aria-label="Rodadas">
            {past.map((b) => (
              <a key={b.key} href={archiveHref(b.key)} aria-current={b === board ? 'page' : undefined} data-testid="round-link">
                {roundTitle(b)}
              </a>
            ))}
          </nav>
          {board ? <ArchivedRound key={board.key} board={board} rounds={rounds} onChange={change} /> : <p className="placeholder">Essa rodada não está guardada neste navegador.</p>}
        </div>
      )}
    </div>
  );
}

type Tab = 'lists';
const TABS: { id: Tab; label: string }[] = [{ id: 'lists', label: 'Suas listas' }];

function ArchivedRound({ board }: { board: RoundBoard; rounds: Rounds; onChange: (r: Rounds) => void }) {
  const [tab, setTab] = useState<Tab>('lists');
  const notes = useMemo(() => createNotesStore(notesKeyOf(board.key)), [board.key]);
  useEffect(() => notes.listen(), [notes]);
  return (
    <section className="archive__round" aria-label={roundTitle(board)} data-testid="archived-round">
      <h2>{roundTitle(board)}</h2>
      <p className="muted">Guardada como estava quando o mercado fechou{board.closeAt ? `, ${whenText(board.closeAt)}` : ''}. Não muda mais.</p>
      <div className="tabs" role="tablist">
        {TABS.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)}>{t.label}</button>
        ))}
      </div>
      {tab === 'lists' && <FrozenLists board={board} notes={notes} />}
    </section>
  );
}

/** The frozen rankings and notables, position by position, and the team, read-only. */
function FrozenLists({ board, notes }: { board: RoundBoard; notes: NotesStore }) {
  const people = board.people ?? {};
  const club = (id: number) => board.clubs?.[id] ?? '?';
  const positions = [...new Set([...Object.keys(board.lists.ranked), ...Object.keys(board.lists.watch)])].sort((a, b) => Number(a) - Number(b));
  const name = (id: number) => people[id]?.name ?? 'Jogador sem nome guardado';
  const row = (id: number, n?: number) => {
    const level = board.trust[id];
    return (
      <li key={id} className={`frozen-row${level ? ` trust--${level}` : ''}`} data-testid="frozen-row" data-player={id}>
        {n !== undefined && <span className="frozen-row__num">{n}</span>}
        <span className="frozen-row__name">{name(id)}</span>
        <span className="muted">{people[id] ? club(people[id].club) : ''}</span>
        {level && <span className={`trust-word--${level}`}>{level === 'alta' ? 'Alta' : level === 'media' ? 'Média' : 'Arriscado'}</span>}
        {board.team.players.includes(id) && <span className="frozen-row__team">No time{board.team.captain === id ? ' (capitão)' : ''}</span>}
        <PreNote notes={notes} id={id} />
      </li>
    );
  };
  if (positions.length === 0 && board.team.players.length === 0) return <p className="placeholder">Você não tinha nenhum jogador nas listas nesta rodada.</p>;
  return (
    <div className="frozen-lists">
      {positions.map((pos) => {
        const ranked = board.lists.ranked[pos] ?? [];
        const watch = board.lists.watch[pos] ?? [];
        const first = ranked[0] ?? watch[0];
        if (first === undefined) return null;
        return (
          <section key={pos} className="frozen-lists__col" data-position={pos}>
            <h3>{board.positions?.[pos] ?? 'Posição'}</h3>
            <ol>{ranked.map((id, i) => row(id, i + 1))}</ol>
            {watch.length > 0 && (
              <>
                <h4>Notáveis</h4>
                <ul>{watch.map((id) => row(id))}</ul>
              </>
            )}
          </section>
        );
      })}
    </div>
  );
}


/** The Pre note as it was at the close: text only. */
function PreNote({ notes, id }: { notes: NotesStore; id: number }) {
  const note = useNote(notes, String(id));
  return note.pre ? <p className="frozen-row__note" data-testid="pre-note"><span className="muted">Antes:</span> {note.pre}</p> : null;
}
