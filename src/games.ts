// The round's games (CT-4): which ones show their lineup before the market closes, and the countdown to the close.

import type { Game } from './data/copy';

/**
 * A game "has its lineup before the close" when it kicks off at most this long after the market closes: clubs post
 * their lineup about an hour before kickoff. The owner's answer on CT-4 (2026-12-09): "Up to 1h after close".
 */
export const LINEUP_WINDOW_MS = 60 * 60 * 1000;

export function lineupBeforeClose(game: Pick<Game, 'kickoff'>, marketClose: string | null): boolean {
  if (!marketClose) return false;
  return Date.parse(game.kickoff) <= Date.parse(marketClose) + LINEUP_WINDOW_MS;
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** "O mercado fecha em 1 dia e 4 horas", "… em 3 horas e 12 minutos", "… em 45 segundos"; or that it has closed. */
export function countdownText(marketClose: string | null, now: number): string {
  if (!marketClose) return 'Ainda não sabemos quando o mercado fecha.';
  const left = Date.parse(marketClose) - now;
  if (left <= 0) return 'O mercado já fechou.';
  const s = Math.floor(left / 1000);
  const [d, h, m] = [Math.floor(s / 86400), Math.floor((s % 86400) / 3600), Math.floor((s % 3600) / 60)];
  const parts =
    d > 0 ? [plural(d, 'dia', 'dias'), h > 0 ? plural(h, 'hora', 'horas') : '']
    : h > 0 ? [plural(h, 'hora', 'horas'), m > 0 ? plural(m, 'minuto', 'minutos') : '']
    : m > 0 ? [plural(m, 'minuto', 'minutos')]
    : [plural(s, 'segundo', 'segundos')];
  return `O mercado fecha em ${parts.filter(Boolean).join(' e ')}.`;
}

/** CT-16: where the game is played, from Cartola's fixtures ("local"). */
export const stadiumText = (game: Pick<Game, 'stadium'>) => (game.stadium ? `No ${game.stadium}` : 'O Cartola ainda não disse o estádio.');

const day = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', weekday: 'short', day: '2-digit', month: '2-digit' });
const time = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

/** "qua. 02/12 · 21:30", in Brasília time. */
export const kickoffText = (iso: string) => `${day.format(Date.parse(iso)).replace(',', '')} · ${time.format(Date.parse(iso))}`;
