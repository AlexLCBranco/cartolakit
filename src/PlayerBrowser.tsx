// The player browser (CT-5): every player of the round in one fast list. The star sends a player to the notables of
// his position (CT-7), the other button to the ranking of his position (CT-6). It stays open while you add players.
import { memo, useDeferredValue, useMemo } from 'react';
import type { Copy, Player } from './data/copy';
import { useClubLit } from './highlight';
import { whereIs, type Lists, type Where } from './lists';
import { filterPlayers, nextGame, num2, type Filters, type SortKey } from './players';
import { stadiumText } from './games';

interface Props {
  copy: Copy;
  lists: Lists;
  filters: Filters;
  onFilters: (f: Filters) => void;
  onStar: (p: Player) => void;
  onRank: (p: Player) => void;
  onClose: () => void;
}

const SORTS: [SortKey, string][] = [
  ['average', 'Média'],
  ['price', 'Preço'],
  ['lastScore', 'Última pontuação'],
];

/** "5,5" or "5.5" → 5.5; blank or not a number → null. */
const price = (s: string) => {
  const n = Number(s.trim().replace(',', '.'));
  return s.trim() === '' || Number.isNaN(n) ? null : n;
};

export function PlayerBrowser({ copy, lists, filters, onFilters, onStar, onRank, onClose }: Props) {
  const set = (patch: Partial<Filters>) => onFilters({ ...filters, ...patch });
  const deferred = useDeferredValue(filters);
  const shown = useMemo(() => filterPlayers(copy.players, deferred), [copy.players, deferred]);
  const positions = Object.entries(copy.positions).sort(([a], [b]) => Number(a) - Number(b));
  const clubs = Object.values(copy.clubs).sort((a, b) => a.abbr.localeCompare(b.abbr, 'pt-BR'));
  const statuses = Object.entries(copy.statuses).sort(([, a], [, b]) => a.localeCompare(b, 'pt-BR'));
  const gamePicked = filters.clubs.length === 2;
  const pickedGame = gamePicked ? copy.games.find((g) => filters.clubs.includes(g.home) && filters.clubs.includes(g.away)) : undefined;
  const abbr = (id: number) => copy.clubs[id]?.abbr ?? '?';

  return (
    <section className="player-browser" aria-label="Todos os jogadores">
      <div className="player-browser__bar">
        <h2>Todos os jogadores</h2>
        <p className="player-browser__help">Estrela ☆: o jogador vai para os notáveis da posição dele. “Pôr na lista”: ele vai para a sua lista da posição.</p>
        <button type="button" onClick={onClose}>Fechar jogadores</button>
      </div>

      <div className="filters">
        <input type="search" aria-label="Nome do jogador" placeholder="Digite um nome" value={filters.name} onChange={(e) => set({ name: e.target.value })} autoFocus />
        <select aria-label="Posição" value={filters.position ?? ''} onChange={(e) => set({ position: e.target.value === '' ? null : Number(e.target.value) })}>
          <option value="">Todas as posições</option>
          {positions.map(([id, p]) => <option key={id} value={id}>{p.name}</option>)}
        </select>
        {gamePicked ? (
          <span className="chip" data-testid="game-filter">
            Só o jogo {abbr(filters.clubs[0] ?? 0)} × {abbr(filters.clubs[1] ?? 0)}
            {pickedGame && <span className="chip__where" data-testid="game-where">{stadiumText(pickedGame)}</span>}
            <button type="button" onClick={() => set({ clubs: [] })} title="Mostrar os jogadores de todos os times de novo">Ver todos os times</button>
          </span>
        ) : (
          <select aria-label="Time" value={filters.clubs[0] ?? ''} onChange={(e) => set({ clubs: e.target.value === '' ? [] : [Number(e.target.value)] })}>
            <option value="">Todos os times</option>
            {clubs.map((c) => <option key={c.id} value={c.id}>{c.abbr}</option>)}
          </select>
        )}
        <label className="price-range">
          Preço de C$
          <input inputMode="decimal" aria-label="Preço mínimo" placeholder="0" defaultValue={filters.minPrice ?? ''} onChange={(e) => set({ minPrice: price(e.target.value) })} />
          até C$
          <input inputMode="decimal" aria-label="Preço máximo" placeholder="sem limite" defaultValue={filters.maxPrice ?? ''} onChange={(e) => set({ maxPrice: price(e.target.value) })} />
        </label>
        <select aria-label="Situação" value={filters.status ?? ''} onChange={(e) => set({ status: e.target.value === '' ? null : Number(e.target.value) })}>
          <option value="">Todas as situações</option>
          {statuses.map(([id, s]) => <option key={id} value={id}>{s}</option>)}
        </select>
        <label className="sort">
          Ordem:
          <select aria-label="Ordenar por" value={filters.sort} onChange={(e) => set({ sort: e.target.value as SortKey })}>
            {SORTS.map(([k, label]) => <option key={k} value={k}>{label}</option>)}
          </select>
          <button type="button" onClick={() => set({ desc: !filters.desc })} title="Trocar a ordem">
            {filters.desc ? 'Maior primeiro' : 'Menor primeiro'}
          </button>
        </label>
        <span className="count" data-testid="player-count">{shown.length === 1 ? '1 jogador' : `${shown.length} jogadores`}</span>
      </div>

      <div className="player-table-wrap">
        <table className="player-table">
          <thead>
            <tr>
              <th><span className="sr-only">Notável</span></th>
              <th>Nome</th>
              <th>Time</th>
              <th>Posição</th>
              <th title="Quanto custa, em cartoletas (C$)">Preço</th>
              <th title="Quantos pontos ele fez por jogo, em média">Média</th>
              <th title="Em quantos jogos ele entrou">Jogos</th>
              <th title="Quantos pontos ele fez no último jogo">Última</th>
              <th title="O jogo dele nesta rodada. O número é a posição do adversário na tabela.">Jogo da rodada</th>
              <th title="Se ele deve jogar">Situação</th>
              <th><span className="sr-only">Sua lista</span></th>
            </tr>
          </thead>
          <tbody>
            {shown.map((p) => (
              <Row key={p.id} p={p} copy={copy} where={whereIs(lists, p)} onStar={onStar} onRank={onRank} />
            ))}
          </tbody>
        </table>
        {shown.length === 0 && <p className="placeholder player-table__empty">Nenhum jogador com estes filtros.</p>}
      </div>
    </section>
  );
}

const Row = memo(function Row({ p, copy, where, onStar, onRank }: { p: Player; copy: Copy; where: Where; onStar: (p: Player) => void; onRank: (p: Player) => void }) {
  const lit = useClubLit(p.club);
  const pos = copy.positions[p.position]?.name ?? '?';
  const g = nextGame(copy, p.club);
  const opp = g ? copy.clubs[g.opponent]?.abbr ?? '?' : '';
  return (
    <tr className={`player${where ? ` player--${where}` : ''}${lit ? ' player--lit' : ''}`} data-testid="player-row" data-player={p.id} data-where={where ?? ''}>
      <td>
        <button
          type="button"
          className="star"
          aria-pressed={where === 'watch'}
          disabled={where === 'ranked'}
          aria-label={where === 'watch' ? `Tirar ${p.name} dos notáveis` : `Marcar ${p.name} como notável`}
          title={where === 'ranked' ? `Ele já está na sua lista de ${pos}.` : where === 'watch' ? `Ele está nos notáveis de ${pos}. Clique para tirar.` : `Guardar ele nos notáveis de ${pos}: uma lista maior, para ficar de olho.`}
          onClick={() => onStar(p)}
        >
          {where === 'watch' ? '★' : '☆'}
        </button>
      </td>
      <td className="player__name">{p.name}</td>
      <td>{copy.clubs[p.club]?.abbr ?? '?'}</td>
      <td>{pos}</td>
      <td className="num">C$ {num2(p.price)}</td>
      <td className="num">{num2(p.average)}</td>
      <td className="num">{p.games}</td>
      <td className="num">{num2(p.lastScore)}</td>
      <td>
        {g ? (
          <>
            {g.home ? 'Em casa' : 'Fora'}, contra {opp}{g.opponentPos === null ? '' : ` (${g.opponentPos}º)`}
            {!g.valid && <span className="muted"> · não conta</span>}
          </>
        ) : (
          <span className="muted">sem jogo</span>
        )}
      </td>
      <td>{copy.statuses[p.status] ?? '?'}</td>
      <td>
        <button
          type="button"
          className="rank"
          aria-pressed={where === 'ranked'}
          aria-label={where === 'ranked' ? `Tirar ${p.name} da sua lista` : `Pôr ${p.name} na sua lista`}
          title={where === 'ranked' ? `Ele está na sua lista de ${pos}. Clique para tirar.` : `Pôr ele na sua lista de ${pos}, no fim.`}
          onClick={() => onRank(p)}
        >
          {where === 'ranked' ? '✓ Na lista' : 'Pôr na lista'}
        </button>
      </td>
    </tr>
  );
});
