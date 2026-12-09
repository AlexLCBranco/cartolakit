// CT-3: the main screen's frame, the old-copy message, and no English on screen.
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Board } from '../src/App';
import { FIXTURE_COPIED_AT, STALE_AFTER_MS } from '../src/data/copy';
import { fixtureCopy } from './fixture-copy';
import { englishWords } from './english';

const copy = fixtureCopy();
const fresh = FIXTURE_COPIED_AT.getTime() + 60 * 60 * 1000;
const old = FIXTURE_COPIED_AT.getTime() + STALE_AFTER_MS + 60 * 1000;

/** Everything a visitor can read: text, tooltips, labels, the page title. */
const allWords = (root: HTMLElement) =>
  [root.textContent ?? '', document.title, ...[...root.querySelectorAll('[title],[aria-label],[placeholder]')].flatMap((el) => ['title', 'aria-label', 'placeholder'].map((a) => el.getAttribute(a) ?? ''))].join(' ');

beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe('Board', () => {
  it('draws the labelled places: games, six lists, team, notes', () => {
    render(<Board copy={copy} now={fresh} />);
    expect(screen.getByRole('region', { name: 'Jogos da rodada' })).toBeTruthy();
    for (const p of ['Goleiro', 'Lateral', 'Zagueiro', 'Meia', 'Atacante', 'Técnico']) expect(screen.getByRole('region', { name: p })).toBeTruthy();
    expect(screen.getByRole('region', { name: 'Seu time' })).toBeTruthy();
    expect(screen.getByRole('region', { name: 'Suas anotações' })).toBeTruthy();
    expect(screen.getByText('Site não oficial. Não é da Globo nem do Cartola.')).toBeTruthy();
    expect(document.title).toBe('Rodada 38 · Planeje seu time');
  });

  it('says nothing about the copy\'s age while it is fresh', () => {
    render(<Board copy={copy} now={fresh} />);
    expect(screen.queryByTestId('stale-notice')).toBeNull();
  });

  it('says in plain words when the copy is old, with its time in Brasília', () => {
    render(<Board copy={copy} now={old} />);
    expect(screen.getByTestId('stale-notice').textContent).toBe('Estes dados são de 9 de dezembro às 09:00. Faz tempo que o Cartola não responde. Você está vendo a última cópia que temos.');
  });

  it('says when the season is over', () => {
    render(<Board copy={copy} now={fresh} />);
    expect(screen.getByTestId('season-over').textContent).toBe('A temporada 2026 acabou. Você está vendo a última rodada (Rodada 38).');
  });

  it('opens, pins and closes the side panel, and remembers it', () => {
    const { unmount } = render(<Board copy={copy} now={fresh} />);
    expect(screen.queryByRole('complementary')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Tabela' }));
    fireEvent.click(screen.getByRole('button', { name: 'Fixar' }));
    expect(screen.getByRole('complementary', { name: 'Tabela do campeonato' })).toBeTruthy();
    unmount();
    render(<Board copy={copy} now={fresh} />);
    expect(screen.getByRole('button', { name: 'Soltar' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }));
    expect(screen.queryByRole('complementary')).toBeNull();
  });

  it('shows no English word, with every message and the panel open', () => {
    const { container } = render(<Board copy={copy} now={old} />);
    fireEvent.click(screen.getByRole('button', { name: 'Tabela' }));
    expect(englishWords(allWords(container))).toEqual([]);
  });
});

describe('englishWords', () => {
  it('finds English words and leaves Portuguese alone', () => {
    expect(englishWords('Loading the team…')).toEqual(['the', 'loading', 'team']);
    expect(englishWords('Seu time, a data e o placar no jogo')).toEqual([]);
  });
});
