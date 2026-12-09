// CT-8: trust levels — cycling, one click or the C key, the level follows the player from one list to the other.
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Board } from '../src/App';
import { FIXTURE_COPIED_AT } from '../src/data/copy';
import { LISTS_KEY } from '../src/lists';
import { suggested } from '../src/ranking-rules';
import { cycleTrust, nextTrust, TRUST_KEY } from '../src/trust';
import { englishWords } from './english';
import { fixtureCopy, forgetRounds, storedBoard } from './fixture-copy';

const copy = fixtureCopy();
const now = FIXTURE_COPIED_AT.getTime();
const [a, b] = suggested(copy, 3, 2);

beforeEach(() => localStorage.clear());
afterEach(cleanup);

const seed = () => forgetRounds() ?? localStorage.setItem(`ct:${LISTS_KEY}`, JSON.stringify({ ranked: { 3: [a!.id] }, watch: { 3: [b!.id] } }));
const card = (id: number) => document.querySelector<HTMLElement>(`[data-player="${id}"]`)!;
const tag = (id: number) => within(card(id)).getByTestId('trust');

describe('trust levels', () => {
  it('cycle: none → alta → média → arriscado → none', () => {
    expect([undefined, 'alta', 'media', 'arriscado'].map((t) => nextTrust(t as never))).toEqual(['alta', 'media', 'arriscado', undefined]);
    let m = {};
    for (let i = 0; i < 4; i++) m = cycleTrust(m, 7);
    expect(m).toEqual({});
    expect(cycleTrust({}, 7)).toEqual({ 7: 'alta' });
  });

  it('one click on the tag moves the level on, with the word and the stripe; saved', () => {
    seed();
    render(<Board copy={copy} now={now} />);
    expect(tag(a!.id).textContent).toBe('Confiança?');
    fireEvent.click(tag(a!.id));
    expect(tag(a!.id).textContent).toBe('Alta');
    expect(card(a!.id).classList.contains('trust--alta')).toBe(true);
    fireEvent.click(tag(a!.id));
    expect(tag(a!.id).textContent).toBe('Média');
    fireEvent.click(tag(a!.id));
    expect(tag(a!.id).textContent).toBe('Arriscado');
    expect(card(a!.id).classList.contains('trust--arriscado')).toBe(true);
    expect(storedBoard().trust).toEqual({ [a!.id]: 'arriscado' });
    fireEvent.click(tag(a!.id));
    expect(tag(a!.id).textContent).toBe('Confiança?');
    expect(card(a!.id).className).not.toMatch(/trust--/);
    expect(englishWords(document.body.textContent ?? '')).toEqual([]);
  });

  it('the C key on a chosen card moves its level on, on a notable too', () => {
    seed();
    render(<Board copy={copy} now={now} />);
    fireEvent.keyDown(card(b!.id), { key: 'c' });
    expect(tag(b!.id).textContent).toBe('Alta');
    fireEvent.keyDown(card(b!.id), { key: 'C' });
    expect(tag(b!.id).textContent).toBe('Média');
  });

  it('the level belongs to the player: it shows wherever he is', () => {
    forgetRounds();
    localStorage.setItem(`ct:${TRUST_KEY}`, JSON.stringify({ [a!.id]: 'media' }));
    localStorage.setItem(`ct:${LISTS_KEY}`, JSON.stringify({ ranked: {}, watch: { 3: [a!.id] } }));
    render(<Board copy={copy} now={now} />);
    expect(card(a!.id).dataset.testid).toBe('watch-card');
    expect(tag(a!.id).textContent).toBe('Média');
    cleanup();
    forgetRounds();
    localStorage.setItem(`ct:${TRUST_KEY}`, JSON.stringify({ [a!.id]: 'media' }));
    localStorage.setItem(`ct:${LISTS_KEY}`, JSON.stringify({ ranked: { 3: [a!.id] }, watch: {} }));
    render(<Board copy={copy} now={now} />);
    expect(card(a!.id).dataset.testid).toBe('rank-card');
    expect(tag(a!.id).textContent).toBe('Média');
    expect(screen.getAllByTestId('trust').filter((t) => t.dataset.level)).toHaveLength(1);
  });
});
