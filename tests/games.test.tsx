// CT-4: the round's games on the strip.
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Board } from '../src/App';
import { FIXTURE_COPIED_AT } from '../src/data/copy';
import { countdownText, kickoffText, lineupBeforeClose } from '../src/games';
import { LitClubsContext, useClubLit } from '../src/highlight';
import { fixtureCopy } from './fixture-copy';

afterEach(cleanup);
const now = FIXTURE_COPIED_AT.getTime();
const close = '2027-02-03T22:29:00.000Z'; // a made-up close: 19:29 in Brasília

describe('lineupBeforeClose: the game kicks off at most 1 hour after the close', () => {
  it.each([
    ['2027-02-03T19:30:00-03:00', true], // 1 minute after the close
    ['2027-02-03T20:29:00-03:00', true], // exactly 1 hour after
    ['2027-02-03T20:30:00-03:00', false], // 1 hour and 1 minute after
    ['2027-02-04T16:00:00-03:00', false], // the next day
  ])('kickoff %s → %s', (kickoff, expected) => {
    expect(lineupBeforeClose({ kickoff }, close)).toBe(expected);
  });
  it('marks nothing when Cartola gives no close', () => {
    expect(lineupBeforeClose({ kickoff: '2027-02-03T19:30:00-03:00' }, null)).toBe(false);
  });
});

describe('countdownText', () => {
  const at = (ms: number) => Date.parse(close) - ms;
  const MIN = 60_000, HOUR = 60 * MIN, DAY = 24 * HOUR;
  it.each([
    [DAY + 4 * HOUR + 12 * MIN, 'O mercado fecha em 1 dia e 4 horas.'],
    [2 * DAY, 'O mercado fecha em 2 dias.'],
    [3 * HOUR + 12 * MIN, 'O mercado fecha em 3 horas e 12 minutos.'],
    [HOUR, 'O mercado fecha em 1 hora.'],
    [MIN + 30_000, 'O mercado fecha em 1 minuto.'],
    [45_000, 'O mercado fecha em 45 segundos.'],
    [0, 'O mercado já fechou.'],
  ])('%i ms before → %s', (ms, text) => {
    expect(countdownText(close, at(ms))).toBe(text);
  });
  it('says when the close is not known', () => {
    expect(countdownText(null, now)).toBe('Ainda não sabemos quando o mercado fecha.');
  });
});

it('kickoffText is in Brasília time', () => {
  expect(kickoffText('2026-12-02T21:30:00-03:00')).toBe('qua. 02/12 · 21:30');
});

describe('the strip on the board', () => {
  it('shows the round\'s ten games, home on the left, with each club\'s place in the table', () => {
    render(<Board copy={fixtureCopy()} now={now} />);
    const games = screen.getAllByTestId('game');
    expect(games).toHaveLength(10);
    const fla = games.find((g) => g.textContent?.startsWith('FLA'))!;
    expect(fla.textContent).toContain('FLA1º×20ºCHA');
    expect(fla.textContent).toContain('qua. 02/12 · 21:30');
    expect(fla.getAttribute('title')).toBe('FLA (1º) × CHA (20º), no Maracanã. Clique para ver só os jogadores destes dois times.') // Cartola's club data has no full name;
  });

  it('marks exactly the games that kick off up to 1 hour after the close (round 38: all ten at 21:30, close 21:29)', () => {
    render(<Board copy={fixtureCopy()} now={now} />);
    expect(screen.getAllByText('Escalação antes do fechamento')).toHaveLength(10);
  });

  it('marks only the early games when kickoffs are spread out', () => {
    const copy = fixtureCopy();
    copy.marketClose = '2026-12-03T00:29:00.000Z';
    copy.games = copy.games.map((g, i) => ({ ...g, kickoff: i < 3 ? '2026-12-02T21:30:00-03:00' : '2026-12-02T23:00:00-03:00' }));
    render(<Board copy={copy} now={now} />);
    const marked = screen.getAllByTestId('game').filter((g) => within(g).queryByText('Escalação antes do fechamento'));
    expect(marked.map((g) => g.textContent?.slice(0, 3))).toEqual(copy.games.slice(0, 3).map((g) => copy.clubs[g.home]!.abbr));
  });

  it('labels the games that do not count, and does not mark them', () => {
    const copy = fixtureCopy(5); // round 5 had 2 such games
    render(<Board copy={copy} now={now} />);
    const voided = screen.getAllByTestId('game').filter((g) => within(g).queryByText('Não conta na rodada'));
    expect(voided).toHaveLength(2);
    for (const g of voided) expect(within(g).queryByText('Escalação antes do fechamento')).toBeNull();
  });

  it('shows the countdown beside the strip', () => {
    const copy = fixtureCopy();
    render(<Board copy={copy} now={Date.parse(copy.marketClose!) - 3 * 60 * 60 * 1000} />);
    expect(screen.getByTestId('countdown').textContent).toBe('O mercado fecha em 3 horas.');
  });

  it('pointing at a game lights its two clubs, and only while pointing', () => {
    const copy = fixtureCopy();
    const Card = ({ club }: { club: number }) => <i data-testid={`card-${club}`} data-lit={useClubLit(club)} />;
    const { container } = render(<Board copy={copy} now={now} />);
    const fla = screen.getAllByTestId('game').find((g) => g.textContent?.startsWith('FLA'))!;
    fireEvent.mouseEnter(fla);
    expect(container.querySelector('.board')!.getAttribute('data-lit-clubs')).toBe('262 315');
    fireEvent.mouseLeave(fla);
    expect(container.querySelector('.board')!.getAttribute('data-lit-clubs')).toBe('');
    // a card reads the light from the context
    render(<LitClubsContext.Provider value={new Set([262, 315])}><Card club={262} /><Card club={275} /></LitClubsContext.Provider>);
    expect(screen.getByTestId('card-262').getAttribute('data-lit')).toBe('true');
    expect(screen.getByTestId('card-275').getAttribute('data-lit')).toBe('false');
  });
});
