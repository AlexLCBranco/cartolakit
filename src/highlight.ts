// Pointing at a game on the strip lights up the players of its two clubs everywhere they show (CT-4). The cards that
// read this come with their own items: the player browser (CT-5), the rankings (CT-6), the watchlists (CT-7), the team (CT-10).
import { createContext, useContext } from 'react';

export const LitClubsContext = createContext<ReadonlySet<number>>(new Set());

/** Is this club one of the two of the game being pointed at? */
export const useClubLit = (club: number) => useContext(LitClubsContext).has(club);
