# Built — cartolakit

Shipped work only, newest first. Planned work is in `FEATURE_BACKLOG.md`, never here.
New entries name their backlog ID (see CLAUDE.md, "Feature backlog, built list and ideas").

## 2026-12-09

- CT-28 — Odds tab: who is expected to win each game (v0.22.0)
  The side panel has a second tab, "Cotações", with home win, draw and away win for the round's ten games, and the coach card shows his club's win number; they appear once the odds key is in place.
- CT-12 — Luxury reserve ranking (v0.21.0)
  "RL" on any player card adds him to a seventh list, "Reserva de luxo", which mixes positions; each card says whether your team lets him be the luxury reserve, whom he could replace and which reserve he would push off the bench, and the bench offers the first one that fits.
- CT-11 — The bench, with the price rule checked for you (v0.20.0)
  Under the pitch, "Banco de reservas" has one place per position of the formation; a click lists that position's ranking with the too dear players greyed and the reason in words, a reserve who becomes too dear after a starter change turns red, and "RL" marks the luxury reserve.
- CT-24 — Made to be shown on video (v0.19.0)
  "Modo apresentação" makes the cards and the team bigger, hides every button that changes something, and puts the site's name and address on the board and on the big pitch.
- The games' "Escalação antes" tag stays on one line, so a wider font no longer hides a notable player (v0.18.1)
- CT-20 — Round review: your rankings next to what happened, and your mistakes (v0.18.0)
  A past round's "Suas listas" shows each ranked and notable player's real score, marks a notable who beat someone on your list, and averages each trust level; any "Depois" note can be flagged "Foi um erro?", and the flagged notes make the "Suas lições" page, the latest three beside the notepad.
- CT-19 — Results page: how your round went (v0.17.0)
  A past round opens on "Resultado": your team on a pitch with each player's score from Cartola, the captain's score × 1,5 and the total, plus a box for your own summary; the bench swap and luxury reserve lines wait for the bench (CT-11).
- CT-21 — The round's games with their results (v0.16.0)
  A past round's "Jogos" tab shows its ten games with the final scores, kept in your browser so it opens with the network off.
- CT-18 — The round is frozen when the market closes (v0.15.0)
  When the market closes, your lists, notables, trust marks, team and Antes notes for that round stay as they were and can no longer be changed (Ao vivo and Depois notes still can); the next round starts as a copy with empty notes, and "Rodadas passadas" opens every closed round.
- CT-17 — Team window: has this club been playing, and what comes next (v0.14.0)
  Clicking a club on a game or in the table shows its last five and next three games in every competition and its days of rest before and after this round's game; the same two numbers show small on each game.
- Notable players keep their Cartola status on their one line, so about 26 still fit (v0.13.1)
- CT-16 — Stadium and weather on each game (stadium only) (v0.13.0)
  Opening a game (or its box) says where it is played, "No Maracanã"; the weather was left out because Open-Meteo's free plan does not allow a site that will earn money (I-7).
- CT-15 — Who is confirmed to start (v0.12.0)
  Every game on the strip has a button that opens both clubs' X profiles and, for the games whose lineup comes out before the close, your listed players of each club to tick; anyone not ticked gets "Não está na escalação" on his card and on the pitch, with "Trocar por …" offering the next out.
- CT-14 — Side panel with the league table (v0.11.0)
  "Tabela" (or the T key) slides in the full Brasileirão table, computed from every result of the season, with each club's game of this round beside it; "Fixar" keeps it open beside everything.
- Coach card: how his club's players scored in the last 5 rounds (v0.10.0)
  The coach's card adds "Jogadores do FLA nas últimas 5 rodadas: 3,98 pontos por jogo, em média" (only players who went on the field, not the coach).
- CT-13 — The coach card (v0.9.0)
  A coach's card says his club and its place in the table, whom it plays and where ("FLA (1º) joga em casa contra VAS (17º)"), and "Como ele pontua?" opens the rule in plain words with a worked example.
- CT-10 — Your team on a pitch, live as you pick (v0.8.0)
  Beside the rankings a pitch shows your team: click a card (or its "+ Time") and he takes a free place of his position, click him on the pitch and he leaves; the formation switch, what you have to spend (typed by you, 100 to start), the C for captain, trust colours and "Escalação antes" are on it, and "Ver campo grande" shows it full screen.
- CT-9 — Notes: Pre / Live / Post on every card, and a notepad to yourself (v0.7.0)
  Every card has a ✎ that slides its note open under it (Antes, Ao vivo or Depois, following the round by itself unless you pick one), "Mostrar todas" / "Esconder todas" open or close them all, and the notepad on the right keeps notes only you see.
- CT-8 — How much you trust each pick (v0.6.0)
  Every card has a trust mark (Alta, Média, Arriscado or none) shown as a coloured stripe and a word; one click on it, or the C key on the card, moves it on, and the mark follows the player from one list to the other.
- CT-7 — Notable players: a bigger list under each ranking (v0.5.0)
  Under each ranking the notable players show one short line each (name, club, price, opponent), about 26 in view when the ranking is short; pointing at one opens his full numbers, and you drag players between the two lists.
- CT-6 — Power rankings: six lists you drag (v0.4.0)
  Each position has big cards you drag to reorder (the numbers follow), a line under the starters of the formation (4-4-2, Cartola's default, until the team's formation switch exists) with the next card marked "Próximo a entrar", and a "Começar com 10 sugeridos" button on an empty list.
- CT-5 — Player browser with a star (v0.3.0)
  "Ver todos os jogadores" (or "+ Jogadores" on a list, or a click on a game) opens every player with his numbers and game; the star puts him in that position's notables, "Pôr na lista" in its list, and it stays open while you add.
- CT-4 — The round's games, always on screen (v0.2.0)
  A strip on top shows the round's ten games with day, time and each club's place, marks the games that start up to 1 hour after the market closes, labels the games that do not count, and counts down to the close.
- CT-3 — The site's skeleton: Portuguese, one screen, a timed copy of Cartola's data (v0.1.0)
  The main screen opens in Portuguese with labelled places for the games, the six lists, the team and the notes, read from our own copy of Cartola's data; it goes online once you do the steps in `SETUP.md`.
- CT-2 — The rules, written down from Cartola's own pages (no app version yet)
  `RULES.md` lists each rule with its source and what was not found; please read it once and correct it.
- CT-1 — Check what Cartola's data gives us, and keep a copy of 2026 (no app version yet)
  Cartola's data answers with no login; the whole 2026 season is saved, and `DATA.md` answers the nine questions.

### Internal

- The CT-24 test checks bigger cards by the size of the name, not the card (the card loses its edit buttons, so on CI it got shorter)
- Archive tests open the "Suas listas" tab first, since "Resultado" became the first tab (CT-19)
- Notable lines back to one short line after the notes were added (v0.7.1)
- Backlog notes: CT-4 blocked then answered (lineup mark: up to 1 hour after the close), CT-5 unblocked
- The table test retries the T key: on a loaded full run it could be pressed before the key listener was attached
