// CT-28: the side panel's second tab. The round's games, each with three numbers: home win, draw, away win, in decimal
// odds, from our timer's copy (src/data/odds.ts). Nothing else: no totals, no handicaps, no bookmaker comparison.
import type { Copy, Game } from './data/copy';
import { oddsStale, oddsText, type GameOdds } from './data/odds';
import { whenText } from './format';

/** The first game that has odds, for the worked example. */
const example = (copy: Copy) => {
  const g = copy.games.find((x) => copy.odds?.byGame[x.id]);
  return g ? { g, o: copy.odds!.byGame[g.id]! } : null;
};

export function OddsTab({ copy, now }: { copy: Copy; now: number }) {
  const odds = copy.odds;
  if (!odds) return <p className="placeholder" role="status" data-testid="odds-none">Ainda não temos as cotações desta rodada. Elas aparecem aqui quando as casas de aposta abrirem os jogos.</p>;
  const ex = example(copy);
  const abbr = (id: number) => copy.clubs[id]?.abbr ?? '?';
  return (
    <div className="odds" data-testid="odds">
      {oddsStale(odds, now) && (
        <p className="notice notice--stale" role="status" data-testid="odds-stale">
          Estas cotações são de {whenText(odds.copiedAt)}. Elas podem ter mudado desde então.
        </p>
      )}
      <table className="odds__table" data-testid="odds-table">
        <caption>Cotações dos jogos da {copy.roundName}</caption>
        <thead>
          <tr>
            <th scope="col">Jogo</th>
            <th scope="col" title="O time da casa ganha.">Casa</th>
            <th scope="col" title="Os dois times empatam.">Empate</th>
            <th scope="col" title="O time de fora ganha.">Fora</th>
          </tr>
        </thead>
        <tbody>
          {copy.games.map((g) => <OddsRow key={g.id} g={g} o={odds.byGame[g.id]} abbr={abbr} />)}
        </tbody>
      </table>
      <div className="odds__key">
        <p>A cotação é um número das casas de aposta. Ela mostra quem elas acham que vai ganhar.</p>
        <p>Quanto menor o número, mais elas acham que aquilo vai acontecer.</p>
        {ex && (
          <p data-testid="odds-example">
            Exemplo: no jogo {abbr(ex.g.home)} x {abbr(ex.g.away)}, a vitória do {abbr(ex.g.home)} está {oddsText(ex.o.home)} e a do {abbr(ex.g.away)} está {oddsText(ex.o.away)}.
            {' '}{ex.o.home < ex.o.away ? `O número do ${abbr(ex.g.home)} é menor: ele é o favorito.` : ex.o.away < ex.o.home ? `O número do ${abbr(ex.g.away)} é menor: ele é o favorito.` : 'Os números são iguais: nenhum dos dois é o favorito.'}
          </p>
        )}
        <p>Cada número é a média das casas de aposta que tinham o jogo. Copiadas em {whenText(odds.copiedAt)}.</p>
      </div>
    </div>
  );
}

function OddsRow({ g, o, abbr }: { g: Game; o: GameOdds | undefined; abbr: (id: number) => string }) {
  return (
    <tr data-testid="odds-row" data-game={g.id}>
      <th scope="row">{abbr(g.home)} x {abbr(g.away)}</th>
      {o ? (
        <>
          <td title={`Vitória do ${abbr(g.home)}`}>{oddsText(o.home)}</td>
          <td title="Empate">{oddsText(o.draw)}</td>
          <td title={`Vitória do ${abbr(g.away)}`}>{oddsText(o.away)}</td>
        </>
      ) : (
        <td colSpan={3} className="muted" title="As casas de aposta ainda não têm este jogo.">sem cotação ainda</td>
      )}
    </tr>
  );
}
