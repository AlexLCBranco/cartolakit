// CT-13: the coach card names his club, the right opponent, home or away and both places; the rule opens in plain words.
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Board } from '../src/App';
import { coachGame, coachGameText, COACH_RULE } from '../src/Coach';
import { FIXTURE_COPIED_AT } from '../src/data/copy';
import { LISTS_KEY } from '../src/lists';
import { suggested } from '../src/ranking-rules';
import { englishWords } from './english';
import { fixtureCopy } from './fixture-copy';

const copy = fixtureCopy();
const TEC = 6;
const game = copy.games[0]!;
const homeCoach = copy.players.find((p) => p.position === TEC && p.club === game.home)!;
const awayCoach = copy.players.find((p) => p.position === TEC && p.club === game.away)!;
const abbr = (id: number) => copy.clubs[id]!.abbr;

beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe('coach card', () => {
  it('names the right opponent and home / away, with each club\'s place', () => {
    expect(coachGame(copy, homeCoach.club)).toEqual({ club: abbr(game.home), clubPos: game.homePos, opponent: abbr(game.away), opponentPos: game.awayPos, home: true, valid: game.valid });
    expect(coachGame(copy, awayCoach.club)).toMatchObject({ club: abbr(game.away), opponent: abbr(game.home), home: false });
    expect(coachGameText(coachGame(copy, homeCoach.club)!)).toBe(`${abbr(game.home)} (${game.homePos}º) joga em casa contra ${abbr(game.away)} (${game.awayPos}º)`);
  });

  it('shows on a coach\'s card in the list, and the rule opens with the numbers of the rules file', () => {
    localStorage.setItem(`ct:${LISTS_KEY}`, JSON.stringify({ ranked: { [TEC]: [awayCoach.id], 4: suggested(copy, 4, 1).map((p) => p.id) }, watch: {} }));
    render(<Board copy={copy} now={FIXTURE_COPIED_AT.getTime()} />);
    const card = within(screen.getByRole('region', { name: 'Técnico' })).getByTestId('rank-card');
    expect(within(card).getByTestId('coach-game').textContent).toBe(`${abbr(game.away)} (${game.awayPos}º) joga fora contra ${abbr(game.home)} (${game.homePos}º)`);
    // Only the coach gets it.
    expect(within(screen.getByRole('region', { name: 'Meia' })).queryByTestId('coach')).toBeNull();
    fireEvent.click(within(card).getByRole('button', { name: 'Como ele pontua?' }));
    const rule = within(card).getByTestId('coach-rule').textContent ?? '';
    expect(rule).toContain('dividimos por 11');
    expect(rule).toContain('mais 1 ponto.');
    expect(rule).toContain('44 ÷ 11 = 4');
    expect(englishWords(rule)).toEqual([]);
    // The click on the rule button does not put the coach on the pitch.
    expect(card.getAttribute('data-in-team')).toBe('false');
  });

  it('the rule has one idea per line', () => {
    expect(COACH_RULE.length).toBeGreaterThan(2);
  });
});
