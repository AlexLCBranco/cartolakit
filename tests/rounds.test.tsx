// CT-18: the round is frozen when the market closes; the next round starts as a copy; past rounds are an archive.
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { App, Board } from '../src/App';
import { Archive, archiveRoute } from '../src/Archive';
import { FIXTURE_COPIED_AT, type Copy } from '../src/data/copy';
import { EMPTY_LISTS, LISTS_KEY } from '../src/lists';
import { NOTES_KEY } from '../src/notes';
import { suggested } from '../src/ranking-rules';
import { changeBoard, isFrozen, loadRounds, notesKeyOf, openRounds, pastRounds, planKey, ROUNDS_KEY, type Rounds } from '../src/rounds';
import { newTeam } from '../src/team';
import { englishWords } from './english';
import { fixtureCopy, storedBoard } from './fixture-copy';

const HOUR = 3600_000;
const base = fixtureCopy();
const now = FIXTURE_COPIED_AT.getTime();
const close = new Date(now + HOUR).toISOString();
/** Round 37 of 2026 with its market open for one more hour (the fixture's round 38, played as if it were 37). */
const r37: Copy = { ...base, gameOver: false, round: 37, roundName: 'Rodada 37', marketClose: close, games: base.games.map((g) => ({ ...g, homeScore: null, awayScore: null })) };
/** The next round, once its market opened. */
const r38: Copy = { ...r37, round: 38, roundName: 'Rodada 38', marketClose: new Date(now + 100 * HOUR).toISOString() };
const zags = suggested(base, 3, 3);
const start = { lists: EMPTY_LISTS, trust: {}, team: newTeam(base) };
const rank = (ids: number[]) => (b: Rounds['boards'][string]) => ({ ...b, lists: { ...b.lists, ranked: { 3: ids } } });

beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe('the freeze', () => {
  it('a change before the close is kept, with its time; a change at or after the close is refused', () => {
    let r = openRounds(null, start, r37, now);
    expect(r.current).toBe('2026-37');
    r = changeBoard(r, rank([zags[0]!.id]), now + 10 * 60_000)!;
    expect(r.boards['2026-37']!.changedAt).toBe(new Date(now + 10 * 60_000).toISOString());
    expect(changeBoard(r, rank([zags[1]!.id]), Date.parse(close))).toBeNull();
    expect(changeBoard(r, rank([zags[1]!.id]), Date.parse(close) + 1)).toBeNull();
    expect(isFrozen(r.boards['2026-37']!, Date.parse(close))).toBe(true);
  });

  it('the frozen board equals the state at the last change before the close, even for a browser shut at the close', () => {
    let r = openRounds(null, start, r37, now);
    r = changeBoard(r, rank([zags[0]!.id, zags[1]!.id]), now + 1000)!;
    r = changeBoard(r, rank([zags[1]!.id, zags[0]!.id]), Date.parse(close) - 1)!;
    const atClose = r.boards['2026-37']!;
    // The browser is shut; it opens again a day later, after the next round's market opened.
    const later = openRounds(JSON.parse(JSON.stringify(r)) as Rounds, start, r38, now + 24 * HOUR);
    const frozen = later.boards['2026-37']!;
    expect(frozen.lists).toEqual(atClose.lists);
    expect(frozen.changedAt).toBe(atClose.changedAt);
    expect(Date.parse(frozen.changedAt!)).toBeLessThan(Date.parse(close));
    expect(frozen.closed).toBe(true);
    expect(changeBoard({ ...later, current: '2026-37' }, rank([]), now + 24 * HOUR)).toBeNull();
  });

  it('the close time follows Cartola until it has passed, then never moves', () => {
    let r = openRounds(null, start, r37, now);
    const moved = new Date(now + 2 * HOUR).toISOString();
    r = openRounds(r, start, { ...r37, marketClose: moved }, now);
    expect(r.boards['2026-37']!.closeAt).toBe(moved);
    r = openRounds(r, start, { ...r37, marketClose: new Date(now + 5 * HOUR).toISOString() }, now + 3 * HOUR);
    expect(r.boards['2026-37']!.closeAt).toBe(moved);
  });
});

describe('the next round', () => {
  it('starts as a copy of the last one: lists, notables, team and trust kept, notes empty', () => {
    let r = openRounds(null, start, r37, now);
    r = changeBoard(r, (b) => ({ ...b, lists: { ranked: { 3: [zags[0]!.id] }, watch: { 3: [zags[1]!.id] } }, trust: { [zags[0]!.id]: 'alta' }, team: { ...b.team, players: [zags[0]!.id], captain: zags[0]!.id } }), now)!;
    localStorage.setItem(notesKeyOf('2026-37'), JSON.stringify({ [zags[0]!.id]: { pre: 'boa fase', live: '', post: '' } }));
    const next = openRounds(r, start, r38, now + 24 * HOUR);
    expect(next.current).toBe('2026-38');
    const b = next.boards['2026-38']!;
    const old = next.boards['2026-37']!;
    expect(b.lists).toEqual(old.lists);
    expect(b.team).toEqual(old.team);
    expect(b.trust).toEqual(old.trust);
    expect(b.closed).toBe(false);
    expect(localStorage.getItem(notesKeyOf('2026-38'))).toBeNull();
    expect(old.people?.[zags[0]!.id]?.name).toBe(zags[0]!.name);
  });

  it('once the season is over, the board being planned is round 1 of the next season', () => {
    expect(planKey(base)).toBe('2027-1');
    const r = openRounds(openRounds(null, start, r38, now), start, base, now + 1000 * HOUR);
    expect(r.current).toBe('2027-1');
    expect(pastRounds(r, now + 1000 * HOUR).map((b) => b.key)).toEqual(['2026-38']);
  });

  it('the board saved before rounds existed becomes the board of the round being planned, notes included', () => {
    localStorage.setItem(`ct:${LISTS_KEY}`, JSON.stringify({ ranked: { 3: [zags[0]!.id] }, watch: {} }));
    localStorage.setItem(NOTES_KEY, JSON.stringify({ [zags[0]!.id]: { pre: 'nota antiga', live: '', post: '' } }));
    const r = loadRounds(r37, now);
    expect(r.boards['2026-37']!.lists.ranked[3]).toEqual([zags[0]!.id]);
    expect(JSON.parse(localStorage.getItem(notesKeyOf('2026-37'))!)[zags[0]!.id].pre).toBe('nota antiga');
    expect(localStorage.getItem(NOTES_KEY)).toBeNull();
    expect(localStorage.getItem(`ct:${LISTS_KEY}`)).toBeNull();
  });
});

describe('the board on screen', () => {
  const seed = () => {
    localStorage.setItem(`ct:${LISTS_KEY}`, JSON.stringify({ ranked: { 3: zags.map((p) => p.id) }, watch: {} }));
    localStorage.setItem(NOTES_KEY, JSON.stringify({ [zags[0]!.id]: { pre: 'joga em casa', live: '', post: '' } }));
  };

  it('turns read-only at the close: it says so, and clicks change nothing', () => {
    seed();
    const { rerender } = render(<Board copy={r37} now={now} />);
    expect(screen.queryByTestId('frozen-notice')).toBeNull();
    const zagCol = screen.getByRole('region', { name: 'Zagueiro' });
    expect(within(zagCol).getAllByRole('button', { name: /Tirar .* da lista/ })).toHaveLength(3);
    rerender(<Board copy={r37} now={Date.parse(close) + 1000} />);
    expect(screen.getByTestId('frozen-notice').textContent).toContain('Agora não dá mais para mudar.');
    expect(document.querySelector('[data-frozen="true"]')).toBeTruthy();
    expect(within(zagCol).queryByRole('button', { name: '+ Jogadores' })).toBeNull();
    // A click on the trust tag or on the card is refused: nothing saved changes.
    const before = localStorage.getItem(`ct:${ROUNDS_KEY}`);
    act(() => fireEvent.click(within(zagCol).getAllByTestId('trust')[0]!));
    act(() => fireEvent.click(within(zagCol).getAllByTestId('rank-card')[0]!));
    act(() => fireEvent.click(within(zagCol).getAllByTestId('rank-card')[0]!.querySelector('.card__remove')!));
    expect(localStorage.getItem(`ct:${ROUNDS_KEY}`)).toBe(before);
    expect(storedBoard().lists.ranked[3]).toHaveLength(3);
    // The Pre note can be read but not written; the Live one can be written.
    fireEvent.click(within(zagCol).getAllByTestId('note-button')[0]!);
    fireEvent.click(screen.getByRole('radio', { name: 'Antes' }));
    const pre = within(zagCol).getByTestId('note-text') as HTMLTextAreaElement;
    expect(pre.value).toBe('joga em casa');
    expect(pre.readOnly).toBe(true);
    fireEvent.click(screen.getByRole('radio', { name: 'Ao vivo' }));
    expect((within(zagCol).getByTestId('note-text') as HTMLTextAreaElement).readOnly).toBe(false);
    expect(englishWords(document.body.textContent ?? '')).toEqual([]);
  });

  it('past rounds are listed and open as an archive page, as they were at the close', () => {
    seed();
    loadRounds(r37, now);
    const r = loadRounds(r38, now + 24 * HOUR);
    expect(r.current).toBe('2026-38');
    render(<Board copy={r38} now={now + 24 * HOUR} />);
    const link = screen.getByTestId('past-rounds');
    expect(link.textContent).toBe('Rodadas passadas (1)');
    expect(link.getAttribute('href')).toBe('#rodadas');
    cleanup();
    render(<Archive copy={r38} now={now + 24 * HOUR} roundKey={null} />);
    expect(screen.getAllByTestId('round-link').map((a) => a.textContent)).toEqual(['Rodada 37 de 2026']);
    const round = screen.getByTestId('archived-round');
    expect(within(round).getByRole('heading', { level: 2 }).textContent).toBe('Rodada 37 de 2026');
    fireEvent.click(within(round).getByRole('tab', { name: 'Suas listas' }));
    expect(within(round).getAllByTestId('frozen-row').map((x) => x.dataset.player)).toEqual(zags.map((p) => String(p.id)));
    expect(within(round).getByTestId('pre-note').textContent).toContain('joga em casa');
    expect(englishWords(document.body.textContent ?? '')).toEqual([]);
  });

  it('the address picks the page', () => {
    expect(archiveRoute('')).toBeUndefined();
    expect(archiveRoute('#rodadas')).toBeNull();
    expect(archiveRoute('#rodadas/2026-37')).toBe('2026-37');
    expect(archiveRoute('#outra')).toBeUndefined();
    expect(App).toBeTypeOf('function');
  });
});
