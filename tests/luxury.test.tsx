// CT-12: the luxury reserve ranking. Usable / not usable follows the team; the same card edited in one list changes in
// the other; the first usable card is offered for the luxury place, and nothing happens until it is accepted.
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Board } from '../src/App';
import { putOnBench } from '../src/bench';
import { FIXTURE_COPIED_AT, type Player } from '../src/data/copy';
import { LISTS_KEY, toggleRanked, type Lists } from '../src/lists';
import { firstUsable, luxuryList, luxuryStatus, moveLuxury, toggleLuxury } from '../src/luxury';
import { formationById, movePlayer, removePlayer, startWithSuggested } from '../src/ranking-rules';
import { addPlayer, newTeam, type Team } from '../src/team';
import { englishWords } from './english';
import { fixtureCopy, storedBoard } from './fixture-copy';

const copy = fixtureCopy();
const now = FIXTURE_COPIED_AT.getTime();
const byId = new Map(copy.players.map((p) => [p.id, p]));
const [LAT, MEI, ATA] = [2, 4, 5];
const byPrice = (position: number) => {
  const seen = new Set<number>();
  return copy.players.filter((p) => p.position === position).sort((a, b) => b.price - a.price).filter((p) => !seen.has(p.price) && seen.add(p.price));
};
const fill = (team: Team, players: Player[]) => players.reduce((t, p) => addPlayer(t, p, byId, copy.positions).team, team);
const meis = byPrice(MEI);
const atas = byPrice(ATA);

beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe('the list', () => {
  it('RL adds to the bottom and takes off; a drag reorders', () => {
    let l: Lists = { ranked: {}, watch: {} };
    l = toggleLuxury(toggleLuxury(toggleLuxury(l, 1), 2), 3);
    expect(luxuryList(l)).toEqual([1, 2, 3]);
    expect(luxuryList(moveLuxury(l, 3, 0))).toEqual([3, 1, 2]);
    expect(luxuryList(toggleLuxury(l, 2))).toEqual([1, 3]);
  });

  it('changes to the six lists keep the luxury list', () => {
    const [a, b] = meis;
    const l: Lists = { ranked: { [MEI]: [a!.id, b!.id] }, watch: {}, luxury: [a!.id] };
    expect(luxuryList(movePlayer(l, MEI, a!.id, 'watch', 0))).toEqual([a!.id]);
    expect(luxuryList(removePlayer(l, MEI, b!.id))).toEqual([a!.id]);
    expect(luxuryList(toggleRanked(l, atas[0]!))).toEqual([a!.id]);
    expect(luxuryList(startWithSuggested(l, ATA, atas.slice(0, 3)))).toEqual([a!.id]);
  });
});

describe('usable or not follows the team', () => {
  const [dear, mid, cheap] = [meis[0]!, meis[5]!, meis[10]!];

  it('no starter of his position yet: not known', () => {
    expect(luxuryStatus(cheap, newTeam(copy), copy, byId)).toMatchObject({ usable: false, why: 'no-starters' });
  });

  it('cheaper than every starter: usable, naming the starters he could replace', () => {
    const s = luxuryStatus(cheap, fill(newTeam(copy), [mid, dear]), copy, byId);
    expect(s.usable).toBe(true);
    expect(s.starters.map((p) => p.id)).toEqual([mid.id, dear.id]);
  });

  it('dearer than the cheapest starter: not usable, by the price rule', () => {
    expect(luxuryStatus(dear, fill(newTeam(copy), [mid]), copy, byId)).toMatchObject({ usable: false, why: 'price' });
  });

  it('a starter himself: not usable', () => {
    expect(luxuryStatus(mid, fill(newTeam(copy), [mid]), copy, byId)).toMatchObject({ usable: false, why: 'starter' });
  });

  it('a formation with no place for his position: not usable', () => {
    const [l] = byPrice(LAT).slice(-1);
    expect(luxuryStatus(l!, { ...newTeam(copy), formation: formationById(1)!.id }, copy, byId)).toMatchObject({ usable: false, why: 'no-place' });
  });

  it('names the reserve he would push off the bench', () => {
    const t = putOnBench(fill(newTeam(copy), [dear]), mid, formationById(4), byId, copy.positions);
    expect(luxuryStatus(cheap, t, copy, byId).pushesOff?.id).toBe(mid.id);
  });

  it('the first usable card is the one offered; a team change moves the offer', () => {
    const l: Lists = { ranked: {}, watch: {}, luxury: [dear.id, cheap.id] };
    const t = fill(newTeam(copy), [mid]);
    expect(firstUsable(l, t, copy, byId)?.id).toBe(cheap.id);
    // A cheaper starter makes both too dear: nothing is offered.
    expect(firstUsable(l, fill(newTeam(copy), [meis.at(-1)!]), copy, byId)).toBeNull();
    expect(firstUsable(l, { ...t, players: [] }, copy, byId)).toBeNull();
  });
});

describe('on the board', () => {
  const [dear, mid, cheap] = [meis[0]!, meis[5]!, meis[10]!];
  function board() {
    const lists: Lists = { ranked: { [MEI]: [mid.id, dear.id, cheap.id] }, watch: {} };
    localStorage.setItem(`ct:${LISTS_KEY}`, JSON.stringify(lists));
    render(<Board copy={copy} now={now} />);
    return within(screen.getByRole('region', { name: 'Meia' })).getAllByTestId('rank-card');
  }
  const column = () => screen.getByTestId('luxury-column');

  it('RL on a card puts him in the seventh list too; the same trust mark in both', () => {
    const cards = board();
    fireEvent.click(within(cards[1]!).getByTestId('rl-button'));
    fireEvent.click(within(cards[2]!).getByTestId('rl-button'));
    const lux = within(column()).getAllByTestId('luxury-card');
    expect(lux.map((c) => c.getAttribute('data-player'))).toEqual([dear.id, cheap.id].map(String));
    expect(within(lux[0]!).getByTestId('position-tag').textContent).toBe('MEI');
    // Still in the Meia list.
    expect(within(screen.getByRole('region', { name: 'Meia' })).getAllByTestId('rank-card')).toHaveLength(3);
    fireEvent.click(within(lux[0]!).getByTestId('trust'));
    expect(within(cards[1]!).getByTestId('trust').getAttribute('data-level')).toBe('alta');
    fireEvent.click(within(cards[1]!).getByTestId('trust'));
    expect(within(lux[0]!).getByTestId('trust').getAttribute('data-level')).toBe('media');
    expect(storedBoard().lists.luxury).toEqual([dear.id, cheap.id]);
    expect(englishWords(column().textContent ?? '')).toEqual([]);
  });

  it('the same note in both lists', () => {
    const cards = board();
    fireEvent.click(within(cards[1]!).getByTestId('rl-button'));
    const lux = within(column()).getByTestId('luxury-card');
    fireEvent.click(within(lux).getByTestId('note-button'));
    fireEvent.change(within(lux).getByTestId('note-text'), { target: { value: 'joga bem fora' } });
    expect((within(cards[1]!).getByTestId('note-text') as HTMLTextAreaElement).value).toBe('joga bem fora');
  });

  it('usable follows the team; the offer waits for a click, then puts him on the bench as RL', () => {
    const cards = board();
    fireEvent.click(within(cards[1]!).getByTestId('rl-button'));
    fireEvent.click(within(cards[2]!).getByTestId('rl-button'));
    const status = (i: number) => within(column()).getAllByTestId('luxury-card')[i]!.getAttribute('data-usable');
    expect([status(0), status(1)]).toEqual(['false', 'false']); // no Meia starter yet
    fireEvent.click(cards[0]!); // mid starts
    expect([status(0), status(1)]).toEqual(['false', 'true']);
    expect(within(column()).getAllByTestId('luxury-status')[0]!.textContent).toContain('Não pode');
    expect(within(column()).getAllByTestId('luxury-starters')[1]!.textContent).toContain(mid.name);
    expect(storedBoard().team.luxury ?? null).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: `Usar ${cheap.name}` }));
    expect(storedBoard().team.bench).toEqual([cheap.id]);
    expect(storedBoard().team.luxury).toBe(cheap.id);
    expect(screen.queryByTestId('luxury-offer')).toBeNull();
  });
});
