// CT-14: the side panel. It slides in over the board, or is pinned beside everything on a wide screen. It has tabs;
// the first is the league table. The odds tab comes with CT-28: until then there is one tab, never an empty one.
import type { Copy } from './data/copy';
import { useClubLit } from './highlight';
import { leagueTable, type Row } from './table';

export const PANEL_KEY = 'panel:v1';
export type PanelTab = 'tabela';
export interface Panel { open: boolean; pinned: boolean; tab: PanelTab }
export const CLOSED_PANEL: Panel = { open: false, pinned: false, tab: 'tabela' };
/** One key opens and closes the panel (not while typing). */
export const PANEL_KEY_LETTER = 't';

const TABS: { id: PanelTab; label: string }[] = [{ id: 'tabela', label: 'Tabela' }];

export function SidePanel({ copy, panel, onPanel }: { copy: Copy; panel: Panel; onPanel: (p: Panel) => void }) {
  const tab = TABS.some((t) => t.id === panel.tab) ? panel.tab : 'tabela';
  return (
    <aside className="side-panel" aria-label="Tabela do campeonato">
      <div className="side-panel__bar">
        <div role="tablist" aria-label="Painel" className="tabs">
          {TABS.map((t) => (
            <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => onPanel({ ...panel, tab: t.id })}>
              {t.label}
            </button>
          ))}
        </div>
        <button type="button" aria-pressed={panel.pinned} onClick={() => onPanel({ ...panel, open: true, pinned: !panel.pinned })} title={panel.pinned ? 'O painel volta a abrir por cima das listas.' : 'O painel fica aberto ao lado de tudo.'}>
          {panel.pinned ? 'Soltar' : 'Fixar'}
        </button>
        <button type="button" onClick={() => onPanel({ ...panel, open: false, pinned: false })} title="Fecha o painel (tecla T).">Fechar</button>
      </div>
      <div role="tabpanel" aria-label="Tabela">
        <LeagueTable copy={copy} />
      </div>
    </aside>
  );
}

function LeagueTable({ copy }: { copy: Copy }) {
  const rows = leagueTable(copy);
  if (!rows) return <p className="placeholder" role="status">Ainda não temos os resultados da temporada. A tabela aparece quando o Cartola responder.</p>;
  return (
    <>
      <table className="league" data-testid="league-table">
        <caption>Brasileirão {copy.season}, depois dos jogos que já acabaram</caption>
        <thead>
          <tr>
            <th scope="col"><abbr title="Posição na tabela">#</abbr></th>
            <th scope="col">Clube</th>
            <th scope="col"><abbr title="Pontos">Pts</abbr></th>
            <th scope="col"><abbr title="Jogos">J</abbr></th>
            <th scope="col"><abbr title="Vitórias">V</abbr></th>
            <th scope="col"><abbr title="Empates">E</abbr></th>
            <th scope="col"><abbr title="Derrotas">D</abbr></th>
            <th scope="col"><abbr title="Saldo de gols: gols feitos menos gols sofridos">SG</abbr></th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => <TableRow key={r.club} row={r} copy={copy} />)}
        </tbody>
      </table>
      <p className="league__key">
        Pts = pontos. J = jogos. V = vitórias. E = empates. D = derrotas. SG = saldo de gols (gols feitos menos gols sofridos).
        Ao lado do clube: contra quem ele joga nesta rodada, em casa ou fora. Vitória vale 3 pontos e empate vale 1. Quem empata em pontos fica na ordem que o Cartola mostra.
      </p>
    </>
  );
}

function TableRow({ row: r, copy }: { row: Row; copy: Copy }) {
  const lit = useClubLit(r.club);
  const club = copy.clubs[r.club];
  const opp = r.thisRound ? copy.clubs[r.thisRound.opponent] : undefined;
  const game = r.thisRound
    ? `Nesta rodada: ${r.thisRound.home ? 'em casa' : 'fora'} contra ${opp?.abbr ?? '?'}`
    : 'Não joga nesta rodada';
  return (
    <tr className={lit ? 'league__row--lit' : undefined} data-testid="league-row" data-club={r.club}>
      <td>{r.place}</td>
      <td>
        <span className="league__club">{club?.abbr ?? '?'}</span>
        <span className="league__game" title={game}>{r.thisRound ? `${opp?.abbr ?? '?'}, ${r.thisRound.home ? 'casa' : 'fora'}` : 'não joga'}</span>
      </td>
      <td className="league__pts">{r.points}</td>
      <td>{r.played}</td>
      <td>{r.wins}</td>
      <td>{r.draws}</td>
      <td>{r.losses}</td>
      <td>{r.goalDiff > 0 ? `+${r.goalDiff}` : r.goalDiff}</td>
    </tr>
  );
}
