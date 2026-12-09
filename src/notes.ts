// CT-9: notes with three slots — before the round (pre), during it (live), after it (post). The behaviour follows
// the Slate's notes (calendarkit src/slate/notes.ts, DATA.md): typing is saved 400 ms after the last key, and at once
// when leaving the box or the page; other open tabs follow. One difference, from CT-9's spec: the slot on show is one
// for the whole board and follows the round by itself (roundPhase), unless the person picks one by hand.
// A card's note belongs to the player (by id), so every place that shows him shows the same note. The notepad is a
// separate store under its own key: it is private and must never go into a shared link (CT-23).
import { createContext, useCallback, useContext, useSyncExternalStore } from 'react';
import type { Copy } from './data/copy';

export const SLOTS = ['pre', 'live', 'post'] as const;
export type Slot = (typeof SLOTS)[number];
export const SLOT_WORD: Record<Slot, string> = { pre: 'Antes', live: 'Ao vivo', post: 'Depois' };
export const SLOT_HELP: Record<Slot, string> = {
  pre: 'Notas de antes da rodada, enquanto o mercado está aberto.',
  live: 'Notas de durante a rodada, com o mercado fechado e os jogos acontecendo.',
  post: 'Notas de depois da rodada, quando os jogos já acabaram.',
};

export interface Note { pre: string; live: string; post: string }
export type NotesMap = Record<string, Note>;
export const EMPTY_NOTE: Note = Object.freeze({ pre: '', live: '', post: '' }) as Note;
export const hasText = (n: Note) => Boolean(n.pre || n.live || n.post);

export const NOTES_KEY = 'ct:notes:v1';
export const NOTEPAD_KEY = 'ct:notepad:v1';
export const NOTEPAD_ID = 'notepad';
/** Typing is saved this long after the last key (and at once on leaving the box or the page). */
export const SAVE_DELAY_MS = 400;

/**
 * The slot the round is in. Pre: the market is open (before its close). Live: the market has closed and the round's
 * games are not all over. Post: every game that counts has its final score (or the season is over). With no close
 * time from Cartola, pre.
 */
export function roundPhase(copy: Pick<Copy, 'gameOver' | 'marketClose' | 'games'>, now: number): Slot {
  if (copy.gameOver) return 'post';
  if (copy.marketClose === null) return 'pre';
  if (now < Date.parse(copy.marketClose)) return 'pre';
  const counted = copy.games.filter((g) => g.valid);
  return counted.length > 0 && counted.every((g) => g.homeScore !== null && g.awayScore !== null) ? 'post' : 'live';
}

/** The slot picked by hand, kept only for the phase it was picked in: when the round moves on, the board follows it again. */
export interface PickedSlot { slot: Slot; phase: Slot }
export const PICKED_SLOT_KEY = 'notes-slot:v1';
export const slotOnShow = (phase: Slot, picked: PickedSlot | null): Slot => (picked && picked.phase === phase ? picked.slot : phase);

export function readNotesMap(raw: string | null): NotesMap {
  if (!raw) return {};
  try {
    const v = JSON.parse(raw) as unknown;
    if (!v || typeof v !== 'object' || Array.isArray(v)) return {};
    const out: NotesMap = {};
    for (const [id, n] of Object.entries(v as Record<string, unknown>)) {
      if (!n || typeof n !== 'object') continue;
      const o = n as Record<string, unknown>;
      out[id] = { pre: typeof o.pre === 'string' ? o.pre : '', live: typeof o.live === 'string' ? o.live : '', post: typeof o.post === 'string' ? o.post : '' };
    }
    return out;
  } catch {
    return {};
  }
}

export interface NotesStore {
  get(id: string): Note;
  set(id: string, patch: Partial<Note>, now?: boolean): void;
  flush(): void;
  subscribe(id: string, fn: () => void): () => void;
  /** Follows other tabs and saves when the page is hidden or left; returns the undo (which saves too). */
  listen(): () => void;
}

export function createNotesStore(key: string, storage: Storage | undefined = typeof localStorage === 'undefined' ? undefined : localStorage, win: Window | undefined = typeof window === 'undefined' ? undefined : window): NotesStore {
  const read = () => {
    try {
      return readNotesMap(storage?.getItem(key) ?? null);
    } catch {
      return {};
    }
  };
  let notes = read();
  const pending = new Map<string, Partial<Note>>();
  const listeners = new Map<string, Set<() => void>>();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const notify = (id: string) => {
    listeners.get(id)?.forEach((f) => f());
    listeners.get('*')?.forEach((f) => f());
  };
  // writes only what changed here, onto what is stored now: another tab's notes on other players survive
  const flush = () => {
    clearTimeout(timer);
    timer = undefined;
    if (!pending.size) return;
    const stored = read();
    for (const [id, patch] of pending) {
      const n = { ...(stored[id] ?? EMPTY_NOTE), ...patch };
      if (hasText(n)) stored[id] = n;
      else delete stored[id];
    }
    pending.clear();
    try {
      if (Object.keys(stored).length) storage?.setItem(key, JSON.stringify(stored));
      else storage?.removeItem(key);
    } catch {
      // full or blocked: kept for this page only
    }
  };
  const onStorage = (e: StorageEvent) => {
    if (e.key !== key && e.key !== null) return;
    const theirs = readNotesMap(e.newValue);
    const before = notes;
    const next: NotesMap = {};
    for (const id of new Set([...Object.keys(before), ...Object.keys(theirs)])) next[id] = { ...(theirs[id] ?? EMPTY_NOTE), ...pending.get(id) };
    notes = next;
    for (const id of Object.keys(next)) {
      const [x, y] = [before[id] ?? EMPTY_NOTE, next[id]!];
      if (x.pre !== y.pre || x.live !== y.live || x.post !== y.post) notify(id);
    }
  };
  const onVisibility = () => document.visibilityState === 'hidden' && flush();
  return {
    get: (id) => notes[id] ?? EMPTY_NOTE,
    set(id, patch, now = false) {
      notes = { ...notes, [id]: { ...(notes[id] ?? EMPTY_NOTE), ...patch } };
      pending.set(id, { ...pending.get(id), ...patch });
      notify(id);
      if (now) flush();
      else {
        clearTimeout(timer);
        timer = setTimeout(flush, SAVE_DELAY_MS);
      }
    },
    flush,
    subscribe(id, fn) {
      let s = listeners.get(id);
      if (!s) listeners.set(id, (s = new Set()));
      s.add(fn);
      return () => s.delete(fn);
    },
    listen() {
      win?.addEventListener('storage', onStorage);
      win?.addEventListener('pagehide', flush);
      win?.document?.addEventListener('visibilitychange', onVisibility);
      return () => {
        flush();
        win?.removeEventListener('storage', onStorage);
        win?.removeEventListener('pagehide', flush);
        win?.document?.removeEventListener('visibilitychange', onVisibility);
      };
    },
  };
}

/** One player's (or the notepad's) note, re-rendering only when it changes. */
export function useNote(store: NotesStore, id: string): Note {
  return useSyncExternalStore(useCallback((fn: () => void) => store.subscribe(id, fn), [store, id]), () => store.get(id));
}

/** What a card needs to show its note: the store, the slot on show, and whether this card's note is open. */
export interface NotesView {
  store: NotesStore;
  slot: Slot;
  isOpen: (id: number) => boolean;
  toggle: (id: number) => void;
  /** CT-18: a slot that can no longer be written (the Pre notes of a frozen round). */
  locked: (slot: Slot) => boolean;
}
/** Outside a board (a card drawn alone): an in-memory store, every note closed. */
const NO_VIEW: NotesView = { store: createNotesStore('none', undefined, undefined), slot: 'pre', isOpen: () => false, toggle: () => {}, locked: () => false };
export const NotesContext = createContext<NotesView>(NO_VIEW);
export const useNotesView = () => useContext(NotesContext);
