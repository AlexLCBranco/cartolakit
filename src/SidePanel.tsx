// CT-14: the side panel. It slides in over the board, or is pinned beside everything on a wide screen. It has tabs;
// the first is the league table, the second the odds of the round's games (CT-28).
import type { Copy } from './data/copy';
import { OddsTab } from './OddsTab';
import { useClubLit } from './highlight';
import { leagueTable, type Row } from './table';

export const PANEL_KEY = 'panel:v1';
export type PanelTab = 'tabela' | 'odds';
export interface Panel { open: boolean; pinned: boolean; tab: PanelTab }
export const CLOSED_PANEL: Panel = { open: false, pinned: false, tab: 'tabela' };
/** One key opens and closes the panel (not while typing). */
export const PANEL_KEY_LETTER = 't';

const TABS: { id: PanelTab; label: string; title: string }[] = [
  { id: 'tabela', label: 'Tabela', title: 'A tabela do campeonato.' },
  { id: 'odds', label: 'Cotações', title: 'Quem as casas de aposta acham que ganha cada jogo da rodada.' },
];

export function SidePanel({ copy, panel, onPanel, onClub, now }: { copy: Copy; panel: Panel; onPanel: (p: Panel) => void; onClub: (club: number) => void; now: number }) {
  const tab = TABS.some((t) => t.id === panel.tab) ? panel.tab : 'tabela';
  return (
    <aside className="side-panel" aria-label="Painel lateral">
      <div className="side-panel__bar">
        <div role="tablist" aria-label="Painel" className="tabs">
          {TABS.map((t) => (
            <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} title={t.title} onClick={() => onPanel({ ...panel, tab: t.id })}>
              {t.label}
            </button>
          ))}
        </div>
        <button type="button" aria-pressed={panel.pinned} onClick={() => onPanel({ ...panel, open: true, pinned: !panel.pinned })} title={panel.pinned ? 'O painel volta a abrir por cima das listas.' : 'O painel fica aberto ao lado de tudo.'}>
          {panel.pinned ? 'Soltar' : 'Fixar'}
        </button>
        <button type="button" onClick={() => onPanel({ ...panel, open: false, pinned: false })} title="Fecha o painel (tecla T).">Fechar</button>
      </div>
      {tab === 'tabela' ? (
        <div role="tabpanel" aria-label="Tabela">
          <LeagueTable copy={copy} onClub={onClub} />
        </div>
      ) : (
        <div role="tabpanel" aria-label="Cotações">
          <OddsTab copy={copy} now={now} />
        </div>
      )}
    </aside>
  );
}

function LeagueTable({ copy, onClub }: { copy: Copy; onClub: (club: number) => void }) {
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
          {rows.map((r) => <TableRow key={r.club} row={r} copy={copy} onClub={onClub} />)}
        </tbody>
      </table>
      <p className="league__key">
        Pts = pontos. J = jogos. V = vitórias. E = empates. D = derrotas. SG = saldo de gols (gols feitos menos gols sofridos).
        Clique no nome de um clube para ver os jogos dele em todos os campeonatos. Ao lado do clube: contra quem ele joga nesta rodada, em casa ou fora. Vitória vale 3 pontos e empate vale 1. Quem empata em pontos fica na ordem que o Cartola mostra.
      </p>
    </>
  );
}

function TableRow({ row: r, copy, onClub }: { row: Row; copy: Copy; onClub: (club: number) => void }) {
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
        <button type="button" className="league__club" data-testid="club-button" title={`Ver os últimos e os próximos jogos do ${club?.abbr ?? '?'}, em todos os campeonatos.`} onClick={() => onClub(r.club)}>{club?.abbr ?? '?'}</button>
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
