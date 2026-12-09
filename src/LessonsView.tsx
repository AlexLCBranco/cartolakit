// CT-20: the lessons page (every Post note flagged as a mistake, newest round first) and the few latest ones shown
// beside the notepad while planning.
import { useEffect, useState } from 'react';
import { archiveHref, roundTitle } from './Archive';
import type { Copy } from './data/copy';
import { lessons, LESSONS_BESIDE_NOTEPAD, LESSONS_HASH, type Lesson } from './lessons';

import { loadRounds } from './rounds';

function LessonItem({ l }: { l: Lesson }) {
  return (
    <li className="lesson" data-testid="lesson">
      <a href={archiveHref(l.key)} className="muted">{roundTitle(l)}</a> · <b>{l.name}</b>
      <p className="lesson__text">{l.text}</p>
    </li>
  );
}

export function LessonsPage({ copy, now }: { copy: Copy; now: number }) {
  const [items] = useState(() => lessons(loadRounds(copy, now)));
  useEffect(() => {
    document.title = 'Suas lições';
  }, []);
  return (
    <div className="archive">
      <header className="archive__bar">
        <a className="button-link" href="#" data-testid="back-to-board">← Voltar para o planejamento</a>
        <h1>Suas lições</h1>
      </header>
      <p className="muted">As notas de “Depois” que você marcou como erro, da rodada mais nova para a mais velha.</p>
      {items.length === 0 ? (
        <p className="placeholder" data-testid="no-lessons">Nenhuma lição ainda. Depois de uma rodada, abra “Rodadas passadas”, escreva a nota de “Depois” de um jogador e clique em “Foi um erro?”.</p>
      ) : (
        <ul className="lessons">{items.map((l) => <LessonItem key={`${l.key}-${l.id}`} l={l} />)}</ul>
      )}
    </div>
  );
}

/** Beside the notepad: the latest lessons; nothing at all while there are none. */
export function LessonsBox({ items }: { items: Lesson[] }) {
  if (items.length === 0) return null;
  return (
    <section className="lessons-box" aria-label="Suas últimas lições">
      <div className="notepad__head">
        <h2>Suas últimas lições</h2>
        <a href={LESSONS_HASH} data-testid="all-lessons">Ver todas</a>
      </div>
      <ul className="lessons">{items.slice(0, LESSONS_BESIDE_NOTEPAD).map((l) => <LessonItem key={`${l.key}-${l.id}`} l={l} />)}</ul>
    </section>
  );
}
