// CT-8: how much the user trusts each pick. Three levels and none; one click (or the C key) on a card moves to the
// next. The level belongs to the player, not to a list, so it follows him everywhere he shows (ranking, notables,
// and later the team and the luxury list). Shown as a coloured stripe AND a word, never colour alone.
import { createContext, useContext } from 'react';

export const LEVELS = ['alta', 'media', 'arriscado'] as const;
export type Trust = (typeof LEVELS)[number];
/** Player id → level; a player with no level is not in the map. */
export type TrustMap = Record<string, Trust>;

export const TRUST_KEY = 'trust:v1';

export const TRUST_WORD: Record<Trust, string> = { alta: 'Alta', media: 'Média', arriscado: 'Arriscado' };
export const TRUST_HELP: Record<Trust, string> = {
  alta: 'Confiança alta: você confia muito nesta escolha.',
  media: 'Confiança média: você confia mais ou menos.',
  arriscado: 'Arriscado: pode dar certo, mas você não confia muito.',
};

/** none → alta → média → arriscado → none. */
export function nextTrust(t: Trust | undefined): Trust | undefined {
  if (t === undefined) return LEVELS[0];
  const i = LEVELS.indexOf(t);
  return i === LEVELS.length - 1 ? undefined : LEVELS[i + 1];
}

export function cycleTrust(map: TrustMap, id: number): TrustMap {
  const next = nextTrust(map[id]);
  const out = { ...map };
  if (next) out[id] = next;
  else delete out[id];
  return out;
}

export const TrustContext = createContext<{ trust: TrustMap; cycle: (id: number) => void }>({ trust: {}, cycle: () => {} });
export const useTrust = (id: number) => {
  const { trust, cycle } = useContext(TrustContext);
  return { level: trust[id], cycle: () => cycle(id) };
};
