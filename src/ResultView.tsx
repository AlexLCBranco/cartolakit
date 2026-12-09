// CT-19: the result page of a past round: the frozen team on a pitch with every player's final score from Cartola,
// the captain's multiplied score, the total, and a box for your own summary of how the round went.
import { useState } from 'react';
import { num2 } from './players';
import { roundResult, type ResultLine } from './results';
import type { RoundBoard } from './rounds';
import { CAPTAIN_MULTIPLIER } from './team';

const ROWS = ['ata', 'mei', 'def', 'gol'] as const;
const x = String(CAPTAIN_MULTIPLIER).replace('.', ',');

export function RoundResultView({ board, waiting, onSummary }: { board: RoundBoard; waiting: boolean; onSummary: (text: string) => void }) {
  const team = board.team;
  if (team.players.length === 0) {
    return (
      <div className="result">
        <p className="placeholder">Você não tinha ninguém no time nesta rodada.</p>
        <Summary board={board} onSummary={onSummary} />
      </div>
    );
  }
  const final = board.final;
  const result = final ? roundResult(team, final) : null;
  const line = (id: number) => result?.lines.find((l) => l.id === id);
  const people = board.people ?? {};
  const abbrOf = (id: number) => board.abbrs?.[people[id]?.position ?? -1] ?? '';
  const at = (abbr: string) => team.players.filter((id) => abbrOf(id) === abbr);
  const captain = result?.lines.find((l) => l.captain);
  const slot = (id: number) => <ResultSlot key={id} board={board} id={id} line={line(id)} />;
  return (
    <div className="result">
      {!final && <p className="muted" data-testid="result-waiting">{waiting ? 'Carregando os pontos…' : 'Os pontos desta rodada ainda não chegaram. Eles aparecem aqui quando os jogos acabarem.'}</p>}
      <div className="result__body">
        <div className="pitch result__pitch" data-testid="result-pitch">
          {ROWS.map((row) => (
            <div key={row} className="pitch__row">{(row === 'def' ? [...at('lat'), ...at('zag')] : at(row)).map(slot)}</div>
          ))}
          {at('tec').length > 0 && <div className="pitch__coach">{at('tec').map(slot)}</div>}
          {at('').length > 0 && <div className="pitch__row">{at('').map(slot)}</div>}
        </div>
        {result && (
          <dl className="result__sum">
            {captain && (
              <div data-testid="result-captain">
                <dt>Capitão: {people[captain.id]?.name ?? '?'}</dt>
                <dd>{captain.points === null ? 'Não entrou em campo: 0' : `${num2(captain.points)} × ${x} = ${num2(captain.counted)}`}</dd>
              </div>
            )}
            <div className="result__total">
              <dt>Total do seu time</dt>
              <dd data-testid="result-total">{num2(result.total)} pontos</dd>
            </div>
            <p className="muted result__how">O total soma os pontos de cada um. O capitão vale {x} vezes. Quem não entrou em campo conta 0: aqui ainda não existe banco de reservas.</p>
          </dl>
        )}
      </div>
      <Summary board={board} onSummary={onSummary} />
    </div>
  );
}

function ResultSlot({ board, id, line }: { board: RoundBoard; id: number; line: ResultLine | undefined }) {
  const p = board.people?.[id];
  const level = board.trust[id];
  const played = line ? line.points !== null : null;
  return (
    <div className={`slot${level ? ` trust--${level}` : ''}${line?.captain ? ' slot--captain' : ''}`} data-testid="result-slot" data-player={id}>
      <span className="slot__name">{p?.name ?? '?'}{line?.captain && <span className="result__c" title={`Capitão: os pontos dele valem ${x} vezes.`}> (C)</span>}</span>
      <span className="slot__meta">{p ? board.clubs?.[p.club] ?? '?' : ''}</span>
      {line && (
        <b className={`result__points${played ? '' : ' muted'}`} data-testid="result-points">
          {played ? num2(line.points!) : 'Não jogou'}
        </b>
      )}
    </div>
  );
}

/** The owner's own words on the round: text and emoji, saved by itself. */
function Summary({ board, onSummary }: { board: RoundBoard; onSummary: (text: string) => void }) {
  const [text, setText] = useState(board.summary ?? '');
  return (
    <label className="result__summary">
      <span>Seu resumo da rodada</span>
      <textarea
        data-testid="round-summary"
        value={text}
        placeholder="Como foi a rodada? Escreva o que quiser, até emoji 😄. Fica salvo sozinho."
        onChange={(e) => { setText(e.target.value); onSummary(e.target.value); }}
      />
    </label>
  );
}
