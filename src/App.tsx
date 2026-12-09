// The one main screen (CT-3). Everything is in view at once while planning: the round's games on top (CT-4), the
// ranking lists (CT-6), the team (CT-10) and the notepad (CT-9), plus a side panel that opens and can be pinned (CT-14).
// This item draws the frame with empty, labelled places; the items above fill them.
// Every word on screen is Brazilian Portuguese (CLAUDE.md); tests/no-english.test.tsx checks it.

import { useCallback, useEffect, useState } from 'react';
import type { Player } from './data/copy';
import { COPY_PATH, isStale, type Copy } from './data/copy';
import { whenText } from './format';
import { load, save } from './storage';
import { SiteVersion } from './SiteVersion';
import { BUILD_INFO } from './build-info';
import { GamesStrip } from './GamesStrip';
import { LitClubsContext } from './highlight';
import { EMPTY_LISTS, LISTS_KEY, toggleRanked, toggleWatch, type Lists } from './lists';
import { NO_FILTERS, type Filters } from './players';
import { PlayerBrowser } from './PlayerBrowser';

type State = { kind: 'loading' } | { kind: 'failed' } | { kind: 'ready'; copy: Copy };

export function App() {
  const [state, setState] = useState<State>({ kind: 'loading' });
  const fetchCopy = useCallback(() => {
    setState({ kind: 'loading' });
    fetch(COPY_PATH, { cache: 'no-cache' })
      .then((r) => (r.ok ? (r.json() as Promise<Copy>) : Promise.reject(new Error(String(r.status)))))
      .then((copy) => setState({ kind: 'ready', copy }))
      .catch(() => setState({ kind: 'failed' }));
  }, []);
  useEffect(fetchCopy, [fetchCopy]);
  const now = useNow(1000);

  return (
    <>
      {state.kind === 'ready' ? (
        <Board copy={state.copy} now={now} />
      ) : (
        <div className="center-message" role={state.kind === 'failed' ? 'alert' : 'status'}>
          {state.kind === 'loading' ? (
            'Carregando…'
          ) : (
            <>
              <p>Não conseguimos carregar os dados agora.</p>
              <p>Tente de novo daqui a pouco.</p>
              <button type="button" onClick={fetchCopy}>Tentar de novo</button>
            </>
          )}
        </div>
      )}
      <SiteVersion {...BUILD_INFO} />
    </>
  );
}

/** The time now, ticking every `ms` (the countdown to the market's close). */
function useNow(ms: number) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return now;
}

interface Panel { open: boolean; pinned: boolean }

export function Board({ copy, now }: { copy: Copy; now: number }) {
  const [panel, setPanel] = useState<Panel>(() => load('panel:v1', { open: false, pinned: false }));
  const changePanel = (next: Panel) => {
    setPanel(next);
    save('panel:v1', next);
  };
  useEffect(() => {
    document.title = `${copy.roundName} · Planeje seu time`;
  }, [copy.roundName]);

  const stale = isStale(copy, now);
  const positions = Object.entries(copy.positions).sort(([a], [b]) => Number(a) - Number(b));
  const panelShown = panel.open || panel.pinned;
  const [lit, setLit] = useState<ReadonlySet<number>>(() => new Set());

  // CT-5: the player browser and the lists it fills.
  const [lists, setLists] = useState<Lists>(() => load(LISTS_KEY, EMPTY_LISTS));
  const change = useCallback((f: (l: Lists) => Lists) => setLists((l) => {
    const next = f(l);
    save(LISTS_KEY, next);
    return next;
  }), []);
  const onStar = useCallback((p: Player) => change((l) => toggleWatch(l, p)), [change]);
  const onRank = useCallback((p: Player) => change((l) => toggleRanked(l, p)), [change]);
  const [browser, setBrowser] = useState<Filters | null>(null);
  const openBrowser = (patch: Partial<Filters>) => setBrowser((f) => ({ ...(f ?? NO_FILTERS), ...patch }));
  const byId = new Map(copy.players.map((p) => [p.id, p]));
  const names = (ids: number[] | undefined) => (ids ?? []).map((id) => byId.get(id)).filter((p): p is Player => p !== undefined);

  return (
    <LitClubsContext.Provider value={lit}>
    <div className={`board${panel.pinned ? ' board--pinned' : ''}`} data-lit-clubs={[...lit].join(' ')}>
      <header className="top">
        <GamesStrip copy={copy} now={now} onPoint={(clubs) => setLit(new Set(clubs))} onPick={(clubs) => openBrowser({ clubs })} />
        <button type="button" className="panel-toggle" aria-expanded={panelShown} onClick={() => changePanel({ ...panel, open: !panelShown, pinned: panelShown ? false : panel.pinned })}>
          {panelShown ? 'Fechar tabela' : 'Tabela'}
        </button>
      </header>

      {(stale || copy.gameOver) && (
        <div className="notices">
          {stale && (
            <p className="notice notice--stale" role="status" data-testid="stale-notice">
              Estes dados são de {whenText(copy.copiedAt)}. Faz tempo que o Cartola não responde. Você está vendo a última cópia que temos.
            </p>
          )}
          {copy.gameOver && (
            <p className="notice" data-testid="season-over">
              A temporada {copy.season} acabou. Você está vendo a última rodada ({copy.roundName}).
            </p>
          )}
        </div>
      )}

      <main className="main">
        <section className="rankings" aria-label="Suas listas">
          <div className="rankings__bar">
            <h2>Suas listas</h2>
            {!browser && <button type="button" onClick={() => openBrowser({})}>Ver todos os jogadores</button>}
          </div>
          {browser && (
            <PlayerBrowser copy={copy} lists={lists} filters={browser} onFilters={setBrowser} onStar={onStar} onRank={onRank} onClose={() => setBrowser(null)} />
          )}
          <div className="ranking-columns">
            {positions.map(([id, p]) => {
              const ranked = names(lists.ranked[id]);
              const watch = names(lists.watch[id]);
              return (
                <section key={id} className="ranking-column" aria-label={p.name}>
                  <div className="ranking-column__head">
                    <h3>{p.name}</h3>
                    <button type="button" className="add" title={`Abrir todos os jogadores, mostrando só: ${p.name}`} onClick={() => openBrowser({ position: Number(id), clubs: [] })}>
                      + Jogadores
                    </button>
                  </div>
                  {ranked.length === 0 && watch.length === 0 && <p className="placeholder">Lista vazia por enquanto.</p>}
                  {ranked.length > 0 && (
                    <ol className="mini-list" data-testid="ranked-list">
                      {ranked.map((pl) => <li key={pl.id}>{pl.name}</li>)}
                    </ol>
                  )}
                  {watch.length > 0 && (
                    <>
                      <h4 title="Jogadores que você marcou com a estrela, para ficar de olho">Notáveis</h4>
                      <ul className="mini-list" data-testid="watch-list">
                        {watch.map((pl) => <li key={pl.id}>★ {pl.name}</li>)}
                      </ul>
                    </>
                  )}
                </section>
              );
            })}
          </div>
        </section>

        <div className="side">
          <section className="team" aria-label="Seu time">
            <h2>Seu time</h2>
            <div className="pitch">
              <p className="placeholder">Aqui vai ficar o seu time, no campo.</p>
            </div>
          </section>
          <section className="notepad" aria-label="Suas anotações">
            <h2>Suas anotações</h2>
            <p className="placeholder">Aqui você vai poder escrever notas para você mesmo.</p>
          </section>
        </div>

        {panelShown && (
          <aside className="side-panel" aria-label="Tabela do campeonato">
            <div className="side-panel__bar">
              <h2>Tabela do campeonato</h2>
              <button type="button" aria-pressed={panel.pinned} onClick={() => changePanel({ open: true, pinned: !panel.pinned })}>
                {panel.pinned ? 'Soltar' : 'Fixar'}
              </button>
              <button type="button" onClick={() => changePanel({ open: false, pinned: false })}>Fechar</button>
            </div>
            <p className="placeholder">A tabela do campeonato vai aparecer aqui.</p>
          </aside>
        )}
      </main>

      <footer className="foot">
        <span>Site não oficial. Não é da Globo nem do Cartola.</span>
        <span>Dados do Cartola copiados em {whenText(copy.copiedAt)}.</span>
      </footer>
    </div>
    </LitClubsContext.Provider>
  );
}
