// CT-3: every word on screen is Brazilian Portuguese. These are English words a page must never show (texts,
// tooltips, labels). Words that are also Portuguese ("time", "data", "no", "home"...) are left out on purpose.
export const ENGLISH = [
  'the', 'and', 'loading', 'error', 'team', 'player', 'players', 'round', 'version', 'built', 'commit', 'table', 'close',
  'pin', 'unpin', 'open', 'retry', 'notes', 'rankings', 'ranking', 'games', 'search', 'save', 'cancel', 'settings', 'menu',
  'back', 'next', 'previous', 'login', 'sign', 'share', 'copy', 'help', 'unofficial', 'your', 'you', 'with', 'from', 'yes',
  'watchlist', 'captain', 'bench', 'budget', 'lineup', 'odds', 'standings', 'weather', 'stadium', 'empty', 'undefined',
  'null', 'NaN', 'true', 'false', 'goalkeeper', 'coach', 'week', 'today', 'tomorrow',
];

/** The English words found in a text (whole words, any case). */
export function englishWords(text: string): string[] {
  const words = new Set(text.split(/[^\p{L}]+/u).filter(Boolean).map((w) => w.toLowerCase()));
  return ENGLISH.filter((w) => words.has(w.toLowerCase()));
}
