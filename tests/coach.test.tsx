// CT-13: the coach card names his club, the right opponent, home or away and both places; the rule opens in plain words.
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Board } from '../src/App';
import { readFileSync } from 'node:fs';
import { coachGame, coachGameText, COACH_RULE, recentText } from '../src/Coach';
import { clubRecent, FIXTURE_COPIED_AT, recentRounds } from '../src/data/copy';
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
    expect(within(card).getByTestId('coach-recent').textContent).toBe(recentText(copy, awayCoach.club));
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

  it('the last 5 finished rounds: the current one only once the season is over', () => {
    expect(recentRounds({ rodada_atual: 38, game_over: true })).toEqual([34, 35, 36, 37, 38]);
    expect(recentRounds({ rodada_atual: 10, game_over: false })).toEqual([5, 6, 7, 8, 9]);
    expect(recentRounds({ rodada_atual: 3, game_over: false })).toEqual([1, 2]);
    expect(recentRounds({ rodada_atual: 1, game_over: false })).toEqual([]);
  });

  it('the club\'s average over the last 5 rounds, counted by hand from the saved scores (no coach, only who played)', () => {
    expect(copy.clubRecent?.rounds).toEqual([34, 35, 36, 37, 38]);
    for (const club of [game.home, game.away]) {
      let total = 0;
      let n = 0;
      for (const r of [34, 35, 36, 37, 38]) {
        const atletas = JSON.parse(readFileSync(`fixtures/2026/pontuados/${r}.json`, 'utf8')).atletas as Record<string, { clube_id: number; posicao_id: number; pontuacao: number; entrou_em_campo: boolean }>;
        for (const a of Object.values(atletas)) if (a.clube_id === club && a.posicao_id !== TEC && a.entrou_em_campo) { total += a.pontuacao; n++; }
      }
      expect(n).toBeGreaterThan(40);
      expect(copy.clubRecent?.byClub[club]).toEqual({ average: Math.round((total / n) * 100) / 100, scores: n });
    }
  });

  it('leaves out the coach and who did not play', () => {
    const r = clubRecent([{ rodada: 1, atletas: { 1: { pontuacao: 4, posicao_id: 4, clube_id: 9 }, 2: { pontuacao: 2, posicao_id: 5, clube_id: 9, entrou_em_campo: true }, 3: { pontuacao: 9, posicao_id: 6, clube_id: 9 }, 4: { pontuacao: 0, posicao_id: 4, clube_id: 9, entrou_em_campo: false } } }], 6);
    expect(r.byClub['9']).toEqual({ average: 3, scores: 2 });
  });

  it('the card says the average in plain words, or that we do not have it', () => {
    const avg = copy.clubRecent!.byClub[game.home]!.average.toFixed(2).replace('.', ',');
    expect(recentText(copy, game.home)).toBe(`Jogadores do ${abbr(game.home)} nas últimas 5 rodadas: ${avg} pontos por jogo, em média.`);
    expect(recentText({ ...copy, clubRecent: null }, game.home)).toBe('Ainda não temos os pontos das últimas rodadas.');
    expect(recentText({ ...copy, clubRecent: undefined }, game.home)).toBe('Ainda não temos os pontos das últimas rodadas.');
  });

  it('the rule has one idea per line', () => {
    expect(COACH_RULE.length).toBeGreaterThan(2);
  });
});
