// CT-24: presentation mode. No edit control in view, nothing can change, notes follow the notes switch, and the site's
// name comes from its one setting.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Board } from '../src/App';
import { FIXTURE_COPIED_AT } from '../src/data/copy';
import { SITE_NAME } from '../src/site';
import { fixtureCopy } from './fixture-copy';
import { englishWords } from './english';

const copy = fixtureCopy();
const now = FIXTURE_COPIED_AT.getTime() + 60 * 60 * 1000;

beforeEach(() => localStorage.clear());
afterEach(cleanup);

/** A board with a ranked list, two players on the pitch, a captain and a trust mark. */
function boardWithTeam() {
  const view = render(<Board copy={copy} now={now} />);
  const ata = screen.getByRole('region', { name: 'Atacante' });
  fireEvent.click(within(ata).getByRole('button', { name: 'Começar com 10 sugeridos' }));
  const teamButtons = within(ata).getAllByTestId('team-button');
  fireEvent.click(teamButtons[0]!);
  fireEvent.click(teamButtons[1]!);
  fireEvent.click(within(screen.getByTestId('pitch')).getAllByTestId('captain')[0]!);
  fireEvent.click(within(ata).getAllByTestId('trust')[0]!);
  return { ...view, ata };
}

const present = () => fireEvent.click(screen.getByRole('button', { name: 'Modo apresentação' }));

describe('presentation mode', () => {
  it('shows no edit control, keeps what you made, and shows the name and address', () => {
    const { ata, container } = boardWithTeam();
    expect(screen.queryByTestId('brand')).toBeNull();
    present();

    expect(container.querySelector('.board')!.getAttribute('data-present')).toBe('true');
    for (const id of ['team-button', 'note-button', 'lineups-button', 'captain', 'note-text']) expect(screen.queryAllByTestId(id)).toEqual([]);
    expect(screen.queryAllByRole('button', { name: /^Tirar .* da lista$|^Tirar .* dos notáveis$/ })).toEqual([]);
    expect(screen.queryByRole('button', { name: /Jogadores$/ })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Ver todos os jogadores' })).toBeNull();
    expect(screen.queryByRole('combobox')).toBeNull();
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(screen.queryByRole('region', { name: 'Suas anotações' })).toBeNull();

    // What was made is still there, as labels.
    expect(within(screen.getByTestId('pitch')).getAllByTestId('slot')).toHaveLength(2);
    expect(screen.getByTestId('captain-mark').textContent).toBe('C');
    expect(screen.getByTestId('formation-name').textContent).toBe('4-4-2');
    const trust = within(ata).getAllByTestId('trust');
    expect(trust).toHaveLength(1);
    expect(trust[0]!.tagName).toBe('SPAN');
    expect(trust[0]!.textContent).toBe('Alta');

    expect(screen.getByTestId('brand').textContent).toBe(`${SITE_NAME}${window.location.host}`);
  });

  it('lets nothing change: a click on a card picks nobody, the C key changes no trust', () => {
    const { ata } = boardWithTeam();
    present();
    const third = within(ata).getAllByTestId('rank-card')[2]!;
    fireEvent.click(third);
    fireEvent.keyDown(third, { key: 'c' });
    expect(within(screen.getByTestId('pitch')).getAllByTestId('slot')).toHaveLength(2);
    expect(third.getAttribute('data-in-team')).toBe('false');
    expect(within(third).queryByTestId('trust')).toBeNull();
  });

  it('shows notes only through the notes switch, and they cannot be typed in', () => {
    const { ata } = boardWithTeam();
    present();
    expect(within(ata).queryAllByTestId('note-text')).toEqual([]);
    fireEvent.click(screen.getByRole('button', { name: 'Mostrar todas' }));
    const notes = within(ata).getAllByTestId('note-text') as HTMLTextAreaElement[];
    expect(notes.length).toBeGreaterThan(0);
    expect(notes.every((n) => n.readOnly)).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Esconder todas' }));
    expect(within(ata).queryAllByTestId('note-text')).toEqual([]);
  });

  it('is remembered, and turning it off brings every control back', () => {
    const first = render(<Board copy={copy} now={now} />);
    present();
    first.unmount();
    render(<Board copy={copy} now={now} />);
    expect(screen.getByTestId('brand')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Sair da apresentação' }));
    expect(screen.queryByTestId('brand')).toBeNull();
    expect(screen.getByRole('region', { name: 'Suas anotações' })).toBeTruthy();
    expect(screen.getByRole('combobox', { name: 'Formação do time' })).toBeTruthy();
  });

  it('shows no English word', () => {
    const { container } = boardWithTeam();
    present();
    const words = [container.textContent ?? '', ...[...container.querySelectorAll('[title],[aria-label]')].flatMap((el) => [el.getAttribute('title') ?? '', el.getAttribute('aria-label') ?? ''])].join(' ');
    expect(englishWords(words)).toEqual([]);
  });
});

describe('the site name', () => {
  it('is written in one place only (src/site.ts)', () => {
    const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : [join(dir, e.name)]));
    const writers = files('src').filter((f) => /\.(tsx?|css)$/.test(f) && readFileSync(f, 'utf8').includes(`'${SITE_NAME}'`));
    expect(writers.map((f) => f.replaceAll('\\', '/'))).toEqual(['src/site.ts']);
  });
});
