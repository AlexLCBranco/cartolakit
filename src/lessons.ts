// CT-20: lessons. After a round, the Post note ("Depois", CT-9) of any card can be flagged as a mistake ("erro").
// The flagged notes of every round make the lessons list, newest round first. Nobody has to use it.
import { readNotesMap } from './notes';
import { notesKeyOf, type RoundBoard, type Rounds } from './rounds';

export const LESSONS_HASH = '#licoes';
/** How many lessons show beside the notepad while planning. */
export const LESSONS_BESIDE_NOTEPAD = 3;

export interface Lesson { key: string; season: number; round: number; id: number; name: string; text: string }

/** Flags or unflags a player's Post note as a mistake. */
export function toggleMistake(b: Pick<RoundBoard, 'mistakes'>, id: number): number[] {
  const now = b.mistakes ?? [];
  return now.includes(id) ? now.filter((x) => x !== id) : [...now, id];
}

/** Every flagged note, newest round first; a flag whose note was emptied is left out. */
export function lessons(rounds: Rounds, storage: Pick<Storage, 'getItem'> | undefined = typeof localStorage === 'undefined' ? undefined : localStorage): Lesson[] {
  const boards = Object.values(rounds.boards).filter((b) => (b.mistakes ?? []).length > 0).sort((a, b) => b.season - a.season || b.round - a.round);
  const out: Lesson[] = [];
  for (const b of boards) {
    let notes: ReturnType<typeof readNotesMap> = {};
    try {
      notes = readNotesMap(storage?.getItem(notesKeyOf(b.key)) ?? null);
    } catch {
      // storage blocked
    }
    for (const id of b.mistakes ?? []) {
      const text = notes[id]?.post ?? '';
      if (text.trim()) out.push({ key: b.key, season: b.season, round: b.round, id, name: b.people?.[id]?.name ?? 'Jogador', text });
    }
  }
  return out;
}
