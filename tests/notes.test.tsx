// CT-9: notes — the slot follows the round, show all / hide all, one card's note, saving, the private notepad.
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Board } from '../src/App';
import { FIXTURE_COPIED_AT, type Copy } from '../src/data/copy';
import { LISTS_KEY } from '../src/lists';
import { notesKeyOf, planKey } from '../src/rounds';
import { forgetRounds } from './fixture-copy';
import { createNotesStore, NOTEPAD_KEY, NOTES_KEY, PICKED_SLOT_KEY, roundPhase, SAVE_DELAY_MS, slotOnShow } from '../src/notes';
import { suggested } from '../src/ranking-rules';
import { englishWords } from './english';
import { fixtureCopy } from './fixture-copy';

const copy = fixtureCopy();
const now = FIXTURE_COPIED_AT.getTime();
const zags = suggested(copy, 3, 3);
const HOUR = 3600_000;
// The same round seen at three moments: market open, games on, games over.
const close = new Date(now + HOUR).toISOString();
const open: Copy = { ...copy, gameOver: false, marketClose: close, games: copy.games.map((g) => ({ ...g, homeScore: null, awayScore: null })) };
const playing: Copy = { ...open, marketClose: new Date(now - HOUR).toISOString() };
const over: Copy = { ...copy, gameOver: false, marketClose: new Date(now - HOUR).toISOString() };

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem(`ct:${LISTS_KEY}`, JSON.stringify({ ranked: { 3: zags.map((p) => p.id) }, watch: {} }));
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const card = (id: number) => document.querySelector<HTMLElement>(`[data-player="${id}"]`)!;
const checked = () => screen.getByRole('radio', { checked: true }).textContent;

describe('the slot follows the round', () => {
  it('pre while the market is open, live once it closes, post when every game that counts has its score', () => {
    expect(roundPhase(open, now)).toBe('pre');
    expect(roundPhase(playing, now)).toBe('live');
    expect(roundPhase(over, now)).toBe('post');
    expect(roundPhase(copy, now)).toBe('post'); // the season is over
    expect(roundPhase({ ...open, marketClose: null }, now)).toBe('pre');
  });

  it('a slot picked by hand holds only for the phase it was picked in', () => {
    expect(slotOnShow('pre', null)).toBe('pre');
    expect(slotOnShow('pre', { slot: 'post', phase: 'pre' })).toBe('post');
    expect(slotOnShow('live', { slot: 'post', phase: 'pre' })).toBe('live');
  });

  it('the board shows Antes / Ao vivo / Depois by itself, and a pick holds until the round moves on', () => {
    render(<Board copy={open} now={now} />);
    expect(checked()).toBe('Antes');
    expect(screen.getByTestId('slot-auto').textContent).toBe('segue a rodada');
    cleanup();
    render(<Board copy={playing} now={now} />);
    expect(checked()).toBe('Ao vivo');
    cleanup();
    render(<Board copy={over} now={now} />);
    expect(checked()).toBe('Depois');
    fireEvent.click(screen.getByRole('radio', { name: 'Antes' }));
    expect(checked()).toBe('Antes');
    expect(screen.queryByTestId('slot-auto')).toBeNull();
    expect(JSON.parse(localStorage.getItem(`ct:${PICKED_SLOT_KEY}`)!)).toEqual({ slot: 'pre', phase: 'post' });
    cleanup();
    render(<Board copy={open} now={now} />); // a new round: the pick is over
    expect(checked()).toBe('Antes');
    expect(screen.getByTestId('slot-auto')).toBeTruthy();
    cleanup();
    render(<Board copy={over} now={now} />);
    fireEvent.click(screen.getByTestId('slot-follow'));
    expect(checked()).toBe('Depois');
  });
});

describe('notes on cards', () => {
  it('closed by default; ✎ opens one card only; typing goes in the slot on show and is saved by itself', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    render(<Board copy={open} now={now} />);
    expect(screen.queryAllByTestId('note-text')).toHaveLength(1); // only the notepad
    fireEvent.click(within(card(zags[1]!.id)).getByTestId('note-button'));
    const field = within(card(zags[1]!.id)).getByTestId('note-text');
    expect(within(card(zags[0]!.id)).queryByTestId('note-text')).toBeNull();
    fireEvent.change(field, { target: { value: 'joga em casa' } });
    expect(localStorage.getItem(notesKeyOf(planKey(open)))).toBeNull();
    act(() => void vi.advanceTimersByTime(SAVE_DELAY_MS));
    expect(JSON.parse(localStorage.getItem(notesKeyOf(planKey(open)))!)).toEqual({ [zags[1]!.id]: { pre: 'joga em casa', live: '', post: '' } });
    fireEvent.click(within(card(zags[1]!.id)).getByTestId('note-button'));
    expect(within(card(zags[1]!.id)).queryByTestId('note-text')).toBeNull();
    expect(within(card(zags[1]!.id)).getByTestId('note-button').dataset.has).toBe('true');
    expect(within(card(zags[0]!.id)).getByTestId('note-button').dataset.has).toBe('false');
    expect(englishWords(document.body.textContent ?? '')).toEqual([]);
  });

  it('show all opens every card\'s note; hide all closes them; the slot switch changes which note shows', () => {
    localStorage.setItem(NOTES_KEY, JSON.stringify({ [zags[0]!.id]: { pre: 'antes', live: 'durante', post: 'depois' } }));
    render(<Board copy={open} now={now} />);
    fireEvent.click(screen.getByRole('button', { name: 'Mostrar todas' }));
    expect(screen.getAllByTestId('note-area').filter((a) => a.classList.contains('note-area--open'))).toHaveLength(3);
    expect((within(card(zags[0]!.id)).getByTestId('note-text') as HTMLTextAreaElement).value).toBe('antes');
    fireEvent.click(screen.getByRole('radio', { name: 'Depois' }));
    expect((within(card(zags[0]!.id)).getByTestId('note-text') as HTMLTextAreaElement).value).toBe('depois');
    fireEvent.click(screen.getByRole('button', { name: 'Esconder todas' }));
    expect(screen.getAllByTestId('note-area').filter((a) => a.classList.contains('note-area--open'))).toHaveLength(0);
  });

  it('the note belongs to the player: the same note on his ranked card and his notable line', () => {
    localStorage.setItem(NOTES_KEY, JSON.stringify({ [zags[0]!.id]: { pre: 'nota dele', live: '', post: '' } }));
    render(<Board copy={open} now={now} />);
    fireEvent.click(within(card(zags[0]!.id)).getByTestId('note-button'));
    expect((within(card(zags[0]!.id)).getByTestId('note-text') as HTMLTextAreaElement).value).toBe('nota dele');
    cleanup();
    forgetRounds();
    localStorage.setItem(NOTES_KEY, JSON.stringify({ [zags[0]!.id]: { pre: 'nota dele', live: '', post: '' } }));
    localStorage.setItem(`ct:${LISTS_KEY}`, JSON.stringify({ ranked: {}, watch: { 3: [zags[0]!.id] } }));
    render(<Board copy={open} now={now} />);
    expect(card(zags[0]!.id).dataset.testid).toBe('watch-card');
    fireEvent.click(within(card(zags[0]!.id)).getByTestId('note-button'));
    expect((within(card(zags[0]!.id)).getByTestId('note-text') as HTMLTextAreaElement).value).toBe('nota dele');
  });
});

describe('the notepad', () => {
  it('always in view, same three slots, kept under its own key (never with the cards\' notes)', () => {
    render(<Board copy={playing} now={now} />);
    const pad = within(screen.getByRole('region', { name: 'Suas anotações' })).getByTestId('note-text');
    fireEvent.change(pad, { target: { value: 'lembrar do capitão' } });
    fireEvent.blur(pad);
    expect(JSON.parse(localStorage.getItem(NOTEPAD_KEY)!)).toEqual({ notepad: { pre: '', live: 'lembrar do capitão', post: '' } });
    expect(localStorage.getItem(NOTES_KEY)).toBeNull();
    expect(localStorage.getItem(notesKeyOf(planKey(playing)))).toBeNull();
  });
});

describe('the store', () => {
  it('follows another tab\'s save, but keeps what is being typed here', () => {
    const s = createNotesStore(NOTES_KEY);
    const undo = s.listen();
    s.set('1', { pre: 'aqui' });
    window.dispatchEvent(new StorageEvent('storage', { key: NOTES_KEY, newValue: JSON.stringify({ 1: { pre: 'lá', live: 'x', post: '' }, 2: { pre: 'outro', live: '', post: '' } }) }));
    expect(s.get('1')).toEqual({ pre: 'aqui', live: 'x', post: '' });
    expect(s.get('2').pre).toBe('outro');
    undo();
    expect(JSON.parse(localStorage.getItem(NOTES_KEY)!)['1'].pre).toBe('aqui');
  });
});
