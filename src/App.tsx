// The one main screen (CT-3). Everything is in view at once while planning: the round's games on top (CT-4), the
// ranking lists (CT-6), the team (CT-10) and the notepad (CT-9), plus a side panel that opens and can be pinned (CT-14).
// CT-3 drew the frame with empty, labelled places; the items above fill them.
// Every word on screen is Brazilian Portuguese (CLAUDE.md); tests/no-english.test.tsx checks it.

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { Game, Player } from './data/copy';
import { COPY_PATH, isStale, type Copy } from './data/copy';
import { whenText } from './format';
import { load, save } from './storage';
import { SiteVersion } from './SiteVersion';
import { BUILD_INFO } from './build-info';
import { GamesStrip } from './GamesStrip';
import { LitClubsContext } from './highlight';
import { toggleRanked, toggleWatch, type Lists } from './lists';
import { NO_FILTERS, type Filters } from './players';
import { PlayerBrowser } from './PlayerBrowser';
import { Rankings } from './Rankings';
import { createNotesStore, NOTEPAD_KEY, NotesContext, PICKED_SLOT_KEY, roundPhase, slotOnShow, type NotesView, type PickedSlot } from './notes';
import { Notepad, NotesSwitch } from './NoteBox';
import { cycleTrust, TrustContext } from './trust';
import { formationById, startersIn } from './ranking-rules';
import { Pitch, TeamContext } from './Pitch';
import { CLOSED_PANEL, PANEL_KEY, PANEL_KEY_LETTER, SidePanel, type Panel } from './SidePanel';
import { benchAfterFormation, putOnBench, removeFromBench, setLuxury } from './bench';
import { firstUsable, luxuryList, toggleLuxury } from './luxury';
import { LuxuryColumn, LuxuryContext } from './LuxuryList';
import { addPlayer, changeFormation, removeFromTeam, setCaptain, swapPlayer, type Team } from './team';
import { changeBoard, isFrozen, loadRounds, notesKeyOf, pastRounds, saveRounds, type RoundBoard, type Rounds } from './rounds';
import { Archive, archiveRoute, FrozenNotice, PastRoundsButton } from './Archive';
import { lessons, LESSONS_HASH } from './lessons';
import { LessonsBox, LessonsPage } from './LessonsView';
import { clubsToCheck, isFlagged, startsFor, STARTS_KEY, swapFor, toggleStart, type Starts } from './starts';
import { LineupCheck, StartsContext, type StartsView } from './Lineups';
import { TeamWindow } from './TeamWindow';
import { Brand, PRESENT_KEY, PresentContext, PresentToggle } from './present';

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
  const hash = useHash();
  const route = archiveRoute(hash);

  return (
    <>
      {state.kind === 'ready' ? (
        hash === LESSONS_HASH ? <LessonsPage copy={state.copy} now={now} /> : route === undefined ? <Board key={state.copy.copiedAt} copy={state.copy} now={now} /> : <Archive key={route ?? ''} copy={state.copy} now={now} roundKey={route} />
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

/** The address after "#": the archive's pages live there (CT-18). */
function useHash() {
  const [hash, setHash] = useState(() => window.location.hash);
  useEffect(() => {
    const on = () => setHash(window.location.hash);
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return hash;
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

export function Board({ copy, now }: { copy: Copy; now: number }) {
  const [panel, setPanel] = useState<Panel>(() => load(PANEL_KEY, CLOSED_PANEL));
  const changePanel = useCallback((next: Panel) => {
    setPanel(next);
    save(PANEL_KEY, next);
  }, []);
  const togglePanel = useCallback(() => setPanel((p) => {
    const shown = p.open || p.pinned;
    const next = { ...p, open: !shown, pinned: shown ? false : p.pinned };
    save(PANEL_KEY, next);
    return next;
  }), []);
  // CT-14: the T key opens and closes the panel, unless the user is typing.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== PANEL_KEY_LETTER || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      const t = e.target;
      if (t instanceof HTMLElement && (t.closest('input, textarea, select') || t.isContentEditable)) return;
      togglePanel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [togglePanel]);
  useEffect(() => {
    document.title = `${copy.roundName} · Planeje seu time`;
  }, [copy.roundName]);

  const stale = isStale(copy, now);
  const panelShown = panel.open || panel.pinned;
  const [lit, setLit] = useState<ReadonlySet<number>>(() => new Set());

  // CT-18: the board of the round being planned; frozen (every change refused) once its market has closed.
  const [rounds, setRounds] = useState<Rounds>(() => loadRounds(copy, now));
  // The changes are timed with the clock the board shows (tests set it), read when the change happens.
  const nowRef = useRef(now);
  useLayoutEffect(() => { nowRef.current = now; });
  const board = rounds.boards[rounds.current]!;
  const frozen = isFrozen(board, now);
  // CT-24: presentation mode, remembered; while it is on, every change to the board is refused.
  const [present, setPresent] = useState(() => load(PRESENT_KEY, { on: false }).on);
  const presentRef = useRef(present);
  useLayoutEffect(() => { presentRef.current = present; });
  const changePresent = (on: boolean) => {
    setPresent(on);
    save(PRESENT_KEY, { on });
  };
  const locked = frozen || present;
  const update = useCallback((f: (b: RoundBoard) => RoundBoard) => setRounds((r) => {
    if (presentRef.current) return r;
    const next = changeBoard(r, f, nowRef.current);
    if (!next) return r;
    saveRounds(next);
    return next;
  }), []);
  const { lists, trust, team } = board;
  const latestLessons = useMemo(() => lessons(rounds), [rounds]);
  // CT-5: the player browser and the lists it fills.
  const change = useCallback((f: (l: Lists) => Lists) => update((b) => ({ ...b, lists: f(b.lists) })), [update]);
  const onStar = useCallback((p: Player) => change((l) => toggleWatch(l, p)), [change]);
  const onRank = useCallback((p: Player) => change((l) => toggleRanked(l, p)), [change]);
  // CT-8: trust levels, per player, kept in the browser.
  const cycle = useCallback((id: number) => update((b) => ({ ...b, trust: cycleTrust(b.trust, id) })), [update]);
  const trustValue = useMemo(() => ({ trust, cycle }), [trust, cycle]);
  // CT-9: notes. One slot for the whole board: the round's phase, unless picked by hand for this phase.
  const notes = useMemo(() => createNotesStore(notesKeyOf(board.key)), [board.key]);
  const notepad = useMemo(() => createNotesStore(NOTEPAD_KEY), []);
  useEffect(() => notes.listen(), [notes]);
  useEffect(() => notepad.listen(), [notepad]);
  const phase = roundPhase(copy, now);
  const [picked, setPicked] = useState<PickedSlot | null>(() => load<PickedSlot | null>(PICKED_SLOT_KEY, null));
  const pickSlot = (p: PickedSlot | null) => {
    setPicked(p);
    save(PICKED_SLOT_KEY, p);
  };
  const slot = slotOnShow(phase, picked);
  const [allOpen, setAllOpen] = useState(false);
  const [opened, setOpened] = useState<Record<number, boolean>>({});
  const notesView = useMemo<NotesView>(() => ({
    store: notes,
    slot,
    isOpen: (id) => opened[id] ?? allOpen,
    toggle: (id) => setOpened((o) => ({ ...o, [id]: !(o[id] ?? allOpen) })),
    locked: (s) => present || (frozen && s === 'pre'),
  }), [notes, slot, opened, allOpen, frozen, present]);
  const showAll = (open: boolean) => {
    setAllOpen(open);
    setOpened({});
  };
  const [browser, setBrowser] = useState<Filters | null>(null);
  const openBrowser = (patch: Partial<Filters>) => setBrowser((f) => ({ ...(f ?? NO_FILTERS), ...patch }));
  // CT-10: the team on the pitch. Its formation also draws the line under the starters in the rankings (CT-6).
  const [teamMessage, setTeamMessage] = useState<string | null>(null);
  const byId = useMemo(() => new Map(copy.players.map((p) => [p.id, p])), [copy.players]);
  const keepTeam = (next: Team) => update((b) => ({ ...b, team: next }));
  const names = (ids: number[]) => ids.map((id) => byId.get(id)?.name ?? '?').join(', ');
  const toggleInTeam = (p: Player) => {
    if (locked) return;
    if (team.players.includes(p.id)) {
      keepTeam(removeFromTeam(team, p.id));
      setTeamMessage(null);
      return;
    }
    const r = addPlayer(team, p, byId, copy.positions);
    const pos = copy.positions[p.position]?.name ?? '';
    setTeamMessage(r.full ? `Não cabe mais ninguém de ${pos} no ${formationById(team.formation)?.name}. Tire alguém de ${pos} do campo primeiro.` : null);
    if (!r.full) keepTeam(r.team);
  };
  const teamValue = { inTeam: new Set(team.players), toggle: toggleInTeam };
  // CT-12: the luxury reserve list; its first usable card is offered for the luxury place on the bench.
  const luxuryValue = { has: (id: number) => luxuryList(lists).includes(id), toggle: (id: number) => change((l) => toggleLuxury(l, id)), readOnly: locked };
  const offered = firstUsable(lists, team, copy, byId);
  const luxuryOffer = offered && !locked ? {
    p: offered,
    onAccept: () => {
      keepTeam(setLuxury(putOnBench(team, offered, formationById(team.formation), byId, copy.positions), offered.id));
      setTeamMessage(`${offered.name} está no banco como reserva de luxo.`);
    },
  } : null;
  const onFormation = (id: number) => {
    const r = changeFormation(team, id, byId, copy.positions);
    // CT-11: a reserve whose position has no place in the new formation leaves the bench too.
    const b = benchAfterFormation(r.team, formationById(id), byId, copy.positions);
    keepTeam(b.team);
    const name = formationById(id)?.name;
    const said = [
      r.left.length === 0 ? null : r.left.length === 1 ? `${names(r.left)} saiu do time: não cabe no ${name}.` : `Saíram do time porque não cabem no ${name}: ${names(r.left)}.`,
      b.left.length === 0 ? null : `Saiu do banco porque o ${name} não tem essa posição: ${names(b.left)}.`,
    ].filter(Boolean);
    setTeamMessage(said.length ? said.join(' ') : null);
  };
  const formation = formationById(team.formation);
  // CT-15: the user's ticks of who starts, for this round only.
  const [starts, setStarts] = useState<Starts>(() => startsFor(load<Starts | null>(STARTS_KEY, null), copy));
  const [lineupGame, setLineupGame] = useState<Game | null>(null);
  const [clubWindow, setClubWindow] = useState<number | null>(null);
  const tick = (club: number, id: number) => setStarts((s) => {
    const next = toggleStart(s, club, id);
    save(STARTS_KEY, next);
    return next;
  });
  const toCheck = useMemo(() => clubsToCheck(copy), [copy]);
  const startsView: StartsView = {
    flagged: (p) => isFlagged(starts, toCheck, p),
    swap: (p) => {
      if (!team.players.includes(p.id) || !isFlagged(starts, toCheck, p)) return null;
      const abbr = copy.positions[p.position]?.abbr ?? '';
      const id = swapFor(p, lists, startersIn(formation, abbr), team.players, (x) => { const q = byId.get(x); return q ? isFlagged(starts, toCheck, q) : false; });
      return id === null ? null : byId.get(id) ?? null;
    },
    accept: (out, into) => { keepTeam(swapPlayer(team, out.id, into.id)); setTeamMessage(`${into.name} entrou no lugar de ${out.name}.`); },
  };

  return (
    <LitClubsContext.Provider value={lit}>
    <TrustContext.Provider value={trustValue}>
    <NotesContext.Provider value={notesView}>
    <TeamContext.Provider value={teamValue}>
    <StartsContext.Provider value={startsView}>
    <PresentContext.Provider value={present}>
    <LuxuryContext.Provider value={luxuryValue}>
    <div className={`board${panel.pinned ? ' board--pinned' : ''}${frozen ? ' board--frozen' : ''}${present ? ' board--present' : ''}`} data-frozen={frozen ? 'true' : 'false'} data-present={present ? 'true' : 'false'} data-lit-clubs={[...lit].join(' ')}>
      <header className="top">
        <GamesStrip copy={copy} now={now} onPoint={(clubs) => setLit(new Set(clubs))} onPick={(clubs) => openBrowser({ clubs })} starts={starts} onLineups={setLineupGame} onClub={setClubWindow} />
        {present && <Brand />}
        <PresentToggle on={present} onChange={changePresent} />
        <button type="button" className="panel-toggle" aria-expanded={panelShown} onClick={togglePanel} title="Abre e fecha o painel com a tabela do campeonato e as cotações dos jogos (tecla T).">
          {panelShown ? 'Fechar tabela' : 'Tabela'}
        </button>
      </header>

      {(stale || copy.gameOver || frozen) && (
        <div className="notices">
          {frozen && <FrozenNotice board={board} />}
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
            {!browser && !locked && <button type="button" onClick={() => openBrowser({})}>Ver todos os jogadores</button>}
            {!present && <PastRoundsButton count={pastRounds(rounds, now).length} />}
            <NotesSwitch slot={slot} auto={slot === phase && !(picked && picked.phase === phase)} onSlot={(s) => pickSlot({ slot: s, phase })} onAuto={() => pickSlot(null)} onAll={showAll} />
          </div>
          {browser && !locked && (
            <PlayerBrowser copy={copy} lists={lists} filters={browser} onFilters={setBrowser} onStar={onStar} onRank={onRank} onClose={() => setBrowser(null)} />
          )}
          <Rankings copy={copy} lists={lists} onChange={change} readOnly={locked} formation={formation} onOpenBrowser={(position) => openBrowser({ position, clubs: [] })} extraColumn={<LuxuryColumn copy={copy} lists={lists} team={team} onChange={change} readOnly={locked} />} />
        </section>

        <div className="side">
          <Pitch
            copy={copy}
            team={team}
            readOnly={locked}
            message={teamMessage}
            onRemove={(id) => { keepTeam(removeFromTeam(team, id)); setTeamMessage(null); }}
            onCaptain={(p) => keepTeam(setCaptain(team, p.id, p.position, copy.positions))}
            onFormation={onFormation}
            onBudget={(budget) => update((b) => ({ ...b, team: { ...b.team, budget } }))}
            lists={lists}
            onBenchPut={(p) => { if (!locked) { keepTeam(putOnBench(team, p, formation, byId, copy.positions)); setTeamMessage(null); } }}
            onBenchRemove={(id) => { if (!locked) keepTeam(removeFromBench(team, id)); }}
            onLuxury={(id) => { if (!locked) keepTeam(setLuxury(team, id)); }}
            luxuryOffer={luxuryOffer}
          />
          {!present && <Notepad store={notepad} slot={slot} />}
          {!present && <LessonsBox items={latestLessons} />}
        </div>

        {panelShown && (
          <SidePanel copy={copy} panel={panel} onPanel={changePanel} onClub={setClubWindow} now={now} />
        )}
      </main>

      {lineupGame && !present && <LineupCheck copy={copy} game={lineupGame} lists={lists} starts={starts} onTick={tick} onClose={() => setLineupGame(null)} />}
      {clubWindow !== null && <TeamWindow copy={copy} club={clubWindow} now={now} onClose={() => setClubWindow(null)} />}

      <footer className="foot">
        <span>Site não oficial. Não é da Globo nem do Cartola.</span>
        <span>Dados do Cartola copiados em {whenText(copy.copiedAt)}.</span>
      </footer>
    </div>
    </LuxuryContext.Provider>
    </PresentContext.Provider>
    </StartsContext.Provider>
    </TeamContext.Provider>
    </NotesContext.Provider>
    </TrustContext.Provider>
    </LitClubsContext.Provider>
  );
}
