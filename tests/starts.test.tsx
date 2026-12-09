// CT-15: who is confirmed to start — tick by club, a not-ticked player is flagged, the swap offer names the next out.
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Board } from '../src/App';
import { FIXTURE_COPIED_AT, type Player } from '../src/data/copy';
import xList from '../src/data/club-x.json';
import { LISTS_KEY, type Lists } from '../src/lists';
import { clubsToCheck, isFlagged, noStarts, startsFor, STARTS_KEY, swapFor, toggleStart, xProfile } from '../src/starts';
import { newTeam, swapPlayer, TEAM_KEY } from '../src/team';
import { englishWords } from './english';
import { fixtureCopy } from './fixture-copy';

const copy = fixtureCopy();
const now = FIXTURE_COPIED_AT.getTime();
const FLA = 262;
const [MEI, ATA] = [4, 5];
const of = (club: number, position: number) => copy.players.filter((p) => p.club === club && p.position === position).sort((a, b) => b.average - a.average);
const others = (position: number) => copy.players.filter((p) => p.club !== FLA && p.position === position).sort((a, b) => b.average - a.average);
// Attackers: a Flamengo one first, then three from other clubs. 4-4-2 has 2 attackers: the 3rd is the next out.
const [flaAta] = of(FLA, ATA) as [Player];
const [ata2, ata3, ata4] = others(ATA) as [Player, Player, Player];
const [flaMei] = of(FLA, MEI) as [Player];
const lists: Lists = { ranked: { [ATA]: [flaAta.id, ata2.id, ata3.id, ata4.id] }, watch: { [MEI]: [flaMei.id] } };

const setUp = () => {
  localStorage.setItem(`ct:${LISTS_KEY}`, JSON.stringify(lists));
  localStorage.setItem(`ct:${TEAM_KEY}`, JSON.stringify({ ...newTeam(copy), players: [flaAta.id, ata2.id], captain: flaAta.id }));
};
const flaGame = () => screen.getAllByTestId('game').find((g) => g.textContent?.startsWith('FLA'))!;
const slotOf = (p: Player) => screen.getAllByTestId('slot').find((s) => s.dataset.player === String(p.id))!;
const cardOf = (p: Player) => screen.getAllByTestId('rank-card').find((s) => s.dataset.player === String(p.id))!;

beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe('the rules of the ticks', () => {
  it('asks only for the games whose lineup comes out before the market closes (CT-4\'s mark)', () => {
    expect(clubsToCheck(copy).size).toBe(20); // round 38: every game at 21:30, the market closed at 21:29
    const early = { ...copy, marketClose: '2026-12-02T20:00:00.000Z' }; // 17:00 in Brasília: games 4h30 later
    expect(clubsToCheck(early).size).toBe(0);
  });

  it('flags a listed player of a club only once that club has a tick, and not him', () => {
    const toCheck = clubsToCheck(copy);
    let s = noStarts(copy);
    expect(isFlagged(s, toCheck, flaAta)).toBe(false);
    s = toggleStart(s, FLA, flaMei.id);
    expect(isFlagged(s, toCheck, flaAta)).toBe(true);
    expect(isFlagged(s, toCheck, flaMei)).toBe(false);
    expect(isFlagged(s, toCheck, ata2)).toBe(false); // his club was not checked
    s = toggleStart(s, FLA, flaAta.id);
    expect(isFlagged(s, toCheck, flaAta)).toBe(false);
  });

  it('drops the ticks of another round', () => {
    const old = { ...toggleStart(noStarts(copy), FLA, flaMei.id), round: '2026-37' };
    expect(startsFor(old, copy).ticked).toEqual({});
  });

  it('offers the next out (CT-6) as the swap, skipping anyone in the team or flagged', () => {
    expect(swapFor(flaAta, lists, 2, [flaAta.id, ata2.id], () => false)).toBe(ata3.id);
    expect(swapFor(flaAta, lists, 2, [flaAta.id, ata2.id], (id) => id === ata3.id)).toBe(ata4.id);
    expect(swapFor(flaAta, lists, null, [], () => false)).toBeNull();
  });

  it('swaps in place, and the armband does not move to the new player', () => {
    const t = swapPlayer({ ...newTeam(copy), players: [flaAta.id, ata2.id], captain: flaAta.id }, flaAta.id, ata3.id);
    expect(t.players).toEqual([ata3.id, ata2.id]);
    expect(t.captain).toBeNull();
  });

  it('has a checked X address for every 2026 club but Mirassol, which has none we could check', () => {
    const missing = Object.keys(copy.clubs).filter((id) => !xProfile(Number(id))).map((id) => copy.clubs[id]!.abbr);
    expect(missing).toEqual(['MIR']);
    expect(xProfile(FLA)).toBe('https://x.com/Flamengo');
    for (const c of Object.values(xList.clubs)) expect(c.x).toMatch(/^[A-Za-z0-9_]{1,15}$/);
  });
});

describe('ticking on the board', () => {
  it('ticks by club in one pass; whoever is not ticked is flagged on the board and the team; one click swaps', () => {
    setUp();
    render(<Board copy={copy} now={now} />);
    fireEvent.click(within(flaGame()).getByTestId('lineups-button'));
    const box = screen.getByRole('dialog');
    const fla = within(box).getByRole('region', { name: 'FLA' });
    expect(within(fla).getByTestId('x-link').getAttribute('href')).toBe('https://x.com/Flamengo');
    expect(within(fla).getAllByRole('checkbox')).toHaveLength(2); // the ranked attacker and the notable midfielder
    fireEvent.click(within(fla).getByLabelText(new RegExp(flaMei.name)));
    expect(within(fla).getByTestId('lineup-count').textContent).toBe('1 de 2 marcados como titulares.');
    fireEvent.click(within(box).getByRole('button', { name: 'Fechar' }));

    expect(within(flaGame()).getByTestId('lineups-button').textContent).toBe('Conferir quem joga'); // the other club is not checked yet
    expect(within(cardOf(flaAta)).getByTestId('not-starting').textContent).toBe('Não está na escalação');
    expect(within(slotOf(flaAta)).getByTestId('not-starting')).toBeTruthy();
    expect(within(cardOf(ata2)).queryByTestId('not-starting')).toBeNull();

    const swap = within(slotOf(flaAta)).getByTestId('swap');
    expect(swap.textContent).toBe(`Trocar por ${ata3.name}`);
    fireEvent.click(swap);
    expect(screen.getAllByTestId('slot').map((s) => Number(s.dataset.player))).toContain(ata3.id);
    expect(screen.getAllByTestId('slot').map((s) => Number(s.dataset.player))).not.toContain(flaAta.id);
    expect(screen.getByTestId('team-message').textContent).toBe(`${ata3.name} entrou no lugar de ${flaAta.name}.`);
  });

  it('keeps the ticks after a reload, for this round', () => {
    setUp();
    const { unmount } = render(<Board copy={copy} now={now} />);
    fireEvent.click(within(flaGame()).getByTestId('lineups-button'));
    fireEvent.click(within(screen.getByRole('dialog')).getByLabelText(new RegExp(flaMei.name)));
    unmount();
    expect(JSON.parse(localStorage.getItem(`ct:${STARTS_KEY}`)!)).toEqual({ round: '2026-38', ticked: { [FLA]: [flaMei.id] } });
    render(<Board copy={copy} now={now} />);
    expect(within(cardOf(flaAta)).getByTestId('not-starting')).toBeTruthy();
  });

  it('a game whose lineup comes too late only gives the X links, and asks for no tick', () => {
    setUp();
    render(<Board copy={{ ...copy, marketClose: '2026-12-02T20:00:00.000Z' }} now={now} />);
    const button = within(flaGame()).getByTestId('lineups-button');
    expect(button.textContent).toBe('Escalações no X');
    fireEvent.click(button);
    expect(within(screen.getByRole('dialog')).queryAllByRole('checkbox')).toHaveLength(0);
    expect(within(screen.getByRole('dialog')).getAllByTestId('x-link')).toHaveLength(2);
  });

  it('opening the box does not also open the player browser, and it has no English', () => {
    setUp();
    const { container } = render(<Board copy={copy} now={now} />);
    fireEvent.click(within(flaGame()).getByTestId('lineups-button'));
    expect(screen.queryByRole('region', { name: 'Todos os jogadores' })).toBeNull();
    expect(englishWords(container.textContent ?? '')).toEqual([]);
  });
});

describe('Cartola\'s status on every card', () => {
  it('a notable who is not "Provável" says his status on his one line', () => {
    const nulo = copy.players.find((p) => p.status === 6)!;
    localStorage.setItem(`ct:${LISTS_KEY}`, JSON.stringify({ ranked: {}, watch: { [nulo.position]: [nulo.id] } }));
    render(<Board copy={copy} now={now} />);
    const line = screen.getAllByTestId('watch-card').find((l) => l.dataset.player === String(nulo.id))!;
    expect(within(line).getByTestId('watch-status').textContent).toBe('Nulo');
    expect(line.querySelector('.watch-card__who [data-testid="watch-status"]')).toBeTruthy();
  });
});
