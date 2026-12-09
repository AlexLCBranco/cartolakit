// CT-18: past rounds. Each frozen round opens as an archive page, read-only, as it was when its market closed.
// The page has tabs, like the owner's old spreadsheet had: the round's result (CT-19), your lists next to what
// happened (CT-20) and the round's games (CT-21). The address is #rodadas/<season>-<round>, so a round can be
// bookmarked. Live and Post notes can still be written here; the Pre notes, the lists and the team cannot.
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Copy } from './data/copy';
import { whenText } from './format';
import { createNotesStore, useNote, type NotesStore } from './notes';
import { fetchRoundFile } from './data/round-files';
import { kickoffText } from './games';
import { RoundResultView } from './ResultView';
import { toggleMistake } from './lessons';
import { NoteField } from './NoteBox';
import { num2 } from './players';
import { LEVELS, TRUST_WORD } from './trust';
import { changeAfterClose, loadRounds, notesKeyOf, pastRounds, saveRounds, type RoundBoard, type Rounds } from './rounds';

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
  const change = useCallback((f: (r: Rounds) => Rounds) => setRounds((r) => {
    const next = f(r);
    saveRounds(next);
    return next;
  }), []);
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
          {board ? <ArchivedRound key={board.key} board={board} onChange={change} /> : <p className="placeholder">Essa rodada não está guardada neste navegador.</p>}
        </div>
      )}
    </div>
  );
}

type Tab = 'result' | 'lists' | 'games';
const TABS: { id: Tab; label: string }[] = [{ id: 'result', label: 'Resultado' }, { id: 'lists', label: 'Suas listas' }, { id: 'games', label: 'Jogos' }];

function ArchivedRound({ board, onChange }: { board: RoundBoard; onChange: (f: (r: Rounds) => Rounds) => void }) {
  const [tab, setTab] = useState<Tab>('result');
  const notes = useMemo(() => createNotesStore(notesKeyOf(board.key)), [board.key]);
  useEffect(() => notes.listen(), [notes]);
  // The round's final numbers: read once from our copy, then kept with the round (the archive then works offline).
  const [asked, setAsked] = useState(false);
  useEffect(() => {
    if (board.final) return;
    let live = true;
    void fetchRoundFile(board.season, board.round).then((final) => {
      if (!live) return;
      setAsked(true);
      if (final) onChange((r) => changeAfterClose(r, board.key, { final }));
    });
    return () => { live = false; };
    // asked once per round shown
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [board.key]);
  return (
    <section className="archive__round" aria-label={roundTitle(board)} data-testid="archived-round">
      <h2>{roundTitle(board)}</h2>
      <p className="muted">Guardada como estava quando o mercado fechou{board.closeAt ? `, ${whenText(board.closeAt)}` : ''}. Não muda mais.</p>
      <div className="tabs" role="tablist">
        {TABS.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)}>{t.label}</button>
        ))}
      </div>
      {tab === 'result' && <RoundResultView board={board} waiting={!board.final && !asked} onSummary={(summary) => onChange((r) => changeAfterClose(r, board.key, { summary }))} />}
      {tab === 'lists' && <FrozenLists board={board} notes={notes} onMistake={(id) => onChange((r) => changeAfterClose(r, board.key, { mistakes: toggleMistake(r.boards[board.key]!, id) }))} />}
      {tab === 'games' && <RoundGames board={board} waiting={!board.final && !asked} />}
    </section>
  );
}

/** The frozen rankings and notables, position by position, and the team, read-only. */
function FrozenLists({ board, notes, onMistake }: { board: RoundBoard; notes: NotesStore; onMistake: (id: number) => void }) {
  const people = board.people ?? {};
  // CT-20: each player's score in the round, filled in by itself once our copy has it.
  const score = (id: number): number | null => {
    const s = board.final?.scores[id];
    return s && s.played ? s.points : null;
  };
  /** Notables who scored more than one of the ranked players of their position. */
  const beat = (pos: string, id: number) => {
    const mine = score(id);
    const ranked = board.lists.ranked[pos] ?? [];
    return board.final !== undefined && mine !== null && ranked.length > 0 && ranked.some((r) => mine > (score(r) ?? 0));
  };
  const club = (id: number) => board.clubs?.[id] ?? '?';
  const positions = [...new Set([...Object.keys(board.lists.ranked), ...Object.keys(board.lists.watch)])].sort((a, b) => Number(a) - Number(b));
  const name = (id: number) => people[id]?.name ?? 'Jogador sem nome guardado';
  const row = (id: number, n?: number, pos?: string) => {
    const level = board.trust[id];
    const s = score(id);
    const outscored = pos !== undefined && beat(pos, id);
    return (
      <li key={id} className={`frozen-row${level ? ` trust--${level}` : ''}${outscored ? ' frozen-row--beat' : ''}`} data-testid="frozen-row" data-player={id} data-beat={outscored ? 'true' : undefined}>
        {n !== undefined && <span className="frozen-row__num">{n}</span>}
        <span className="frozen-row__name">{name(id)}</span>
        <span className="muted">{people[id] ? club(people[id].club) : ''}</span>
        {level && <span className={`trust-word--${level}`}>{TRUST_WORD[level]}</span>}
        {board.team.players.includes(id) && <span className="frozen-row__team">No time{board.team.captain === id ? ' (capitão)' : ''}</span>}
        {board.final && <b className={`frozen-row__score${s === null ? ' muted' : ''}`} data-testid="frozen-score" title="Os pontos que ele fez nesta rodada, segundo o Cartola.">{s === null ? 'Não jogou' : `${num2(s)} pts`}</b>}
        {outscored && <span className="frozen-row__beat" title="Este notável fez mais pontos que pelo menos um jogador da sua lista.">Fez mais que alguém da sua lista</span>}
        <PreNote notes={notes} id={id} />
        <PostNote notes={notes} id={id} name={name(id)} flagged={(board.mistakes ?? []).includes(id)} onMistake={() => onMistake(id)} />
      </li>
    );
  };
  if (positions.length === 0 && board.team.players.length === 0) return <p className="placeholder">Você não tinha nenhum jogador nas listas nesta rodada.</p>;
  return (
    <>
    {board.final && <TrustSummary board={board} score={score} />}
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
                <ul>{watch.map((id) => row(id, undefined, pos))}</ul>
              </>
            )}
          </section>
        );
      })}
    </div>
    </>
  );
}

/** CT-20: how each trust level did this round, so over the rounds you see whether "Alta" beat "Arriscado". */
function TrustSummary({ board, score }: { board: RoundBoard; score: (id: number) => number | null }) {
  const ids = [...new Set([...Object.values(board.lists.ranked).flat(), ...Object.values(board.lists.watch).flat()])];
  const rows = LEVELS.map((level) => {
    const scores = ids.filter((id) => board.trust[id] === level).map(score).filter((s): s is number => s !== null);
    return { level, n: scores.length, avg: scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : null };
  }).filter((r) => r.n > 0);
  if (rows.length === 0) return null;
  return (
    <p className="trust-summary" data-testid="trust-summary">
      Pela confiança, nesta rodada:{' '}
      {rows.map((r, i) => (
        <span key={r.level} className={`trust-word--${r.level}`}>
          {i > 0 && ' · '}{TRUST_WORD[r.level]}: {num2(r.avg!)} pontos em média ({r.n} {r.n === 1 ? 'jogador que jogou' : 'jogadores que jogaram'})
        </span>
      ))}
    </p>
  );
}

/** CT-20: the Post note, still writable after the close, and the one click that flags it as a mistake. */
function PostNote({ notes, id, name, flagged, onMistake }: { notes: NotesStore; id: number; name: string; flagged: boolean; onMistake: () => void }) {
  const note = useNote(notes, String(id));
  const [open, setOpen] = useState(false);
  const has = note.post.trim() !== '';
  return (
    <div className="frozen-row__post">
      {open || has ? (
        <NoteField store={notes} id={String(id)} slot="post" label={name} autoFocus={open && !has} />
      ) : (
        <button type="button" className="link" onClick={() => setOpen(true)} title="Escrever o que você achou dele depois da rodada.">✎ Nota de depois</button>
      )}
      {has && (
        <button type="button" className={`mistake${flagged ? ' mistake--on' : ''}`} data-testid="mistake" aria-pressed={flagged} title={flagged ? 'Esta nota está nas suas lições. Clique para tirar.' : 'Marque se foi um erro seu. A nota vai para a página de lições, para você aprender com ela.'} onClick={onMistake}>
          {flagged ? 'Erro ✓' : 'Foi um erro?'}
        </button>
      )}
    </div>
  );
}


/** The Pre note as it was at the close: text only. */
function PreNote({ notes, id }: { notes: NotesStore; id: number }) {
  const note = useNote(notes, String(id));
  return note.pre ? <p className="frozen-row__note" data-testid="pre-note"><span className="muted">Antes:</span> {note.pre}</p> : null;
}

/** CT-21: the round's games with their final scores, as saved with the round. */
function RoundGames({ board, waiting }: { board: RoundBoard; waiting: boolean }) {
  const games = board.final?.games ?? board.games ?? [];
  const club = (id: number) => board.clubs?.[id] ?? '?';
  const scored = games.filter((g) => g.homeScore !== null && g.awayScore !== null).length;
  if (games.length === 0) return <p className="placeholder">{waiting ? 'Carregando os jogos…' : 'Os jogos desta rodada não ficaram guardados.'}</p>;
  return (
    <section aria-label="Jogos da rodada" data-testid="round-games">
      {scored < games.length && (
        <p className="muted">{waiting ? 'Carregando os placares…' : scored === 0 ? 'Os placares ainda não chegaram. Eles aparecem aqui quando os jogos acabarem.' : 'Alguns placares ainda não chegaram.'}</p>
      )}
      <ul className="games games--archive">
        {games.map((g) => (
          <li key={g.id} className={`game${g.valid ? '' : ' game--void'}`} data-testid="archived-game">
            <div className="game__teams">
              <span>{club(g.home)}</span>
              <b className="game__score" data-testid="game-score">{g.homeScore === null || g.awayScore === null ? '×' : `${g.homeScore} × ${g.awayScore}`}</b>
              <span>{club(g.away)}</span>
            </div>
            {g.kickoff && <div className="game__when">{kickoffText(g.kickoff)}</div>}
            {!g.valid && <div className="badge badge--void" title="Este jogo não valeu pontos nesta rodada do Cartola.">Não contou na rodada</div>}
          </li>
        ))}
      </ul>
    </section>
  );
}
