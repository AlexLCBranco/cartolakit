# Reports — cartolakit

Newest first. One report per backlog run (CLAUDE.md, "Feature backlog, built list and ideas").

## 2026-12-09 — Batch H: CT-28

- Your answer is recorded (DATA.md, "The Odds API"): The Odds API's free plan. Its terms allow showing and storing the odds on a site that earns money.
- Cost, from their v4 guide: one call for the win / draw / win odds in one region costs 1 credit, and a call that finds no games costs nothing.
- Refresh: the timer asks twice a day, at 06:17 and 18:17 Brasília time, and never on a push or a manual run. That is at most 62 of the 500 credits in a 31-day month. It stops asking if fewer than 50 credits are left.
- Built CT-28 (v0.22.0): the side panel has a second tab, "Cotações", with the ten games and three numbers each (home win, draw, away win). The coach card shows his club's win number. "Odds" is on the repo's list of English words the site must not show, so the tab says "Cotações".
- The key goes in a GitHub secret named ODDS_API_KEY (SETUP.md, "The Odds API"). Until it is there, the tab says there are no odds yet.
- Not checked: no real answer has been seen yet. The test file is made by hand in the guide's shape. The guide does not say which region lists Brazil's games, so we ask "eu". After the first real run, look at the timer's log for "matched to this round".
- To test by hand: how the tab reads (only you can judge that). There is no live site yet (no Cloudflare keys), so there was no live check.
- Batches still waiting, all blocked: G (CT-22: the Supabase keys), H (CT-26, CT-27, CT-29, CT-30), I (CT-31).

## 2026-12-09 — Batch D: CT-11, CT-12

- Your bench price rule is in RULES.md and rules/cartola-rules.json: a reserve may not cost more than the cheapest starter of his position, and the same price is allowed. The other open questions stay "not found" until the 2027 rules come out.
- Built CT-11 (v0.20.0): "Banco de reservas" sits under the pitch, with one place per position of the formation and no coach. Click a place to see that position's ranking in your order: the ones that cost too much are greyed, with the reason. A reserve who costs too much after you change a starter turns red at once, and the reason shows under the bench. "RL" marks the luxury reserve.
- I applied the price rule to the luxury reserve too, because CT-12's spec says so. You never said it outright, so the rules file has a switch for it (appliesToLuxuryReserve). Tell me if that's wrong.
- Not in CT-11: the bench costs nothing from "Você tem", because RULES.md still doesn't know what the bench does to the budget. The past round's page still has no bench swap or luxury reserve lines.
- Built CT-12 (v0.21.0): "RL" on any card adds the player to a seventh list, "Reserva de luxo". The player stays in his own list too, with the same note and trust mark. Each card says whether your team lets him be the luxury reserve, whom he could replace and which reserve he would push off the bench. The bench offers the first one that fits, and one click accepts. Drag to reorder; a filter shows one position.
- Layout fix: the seventh column made the six lists narrower, and "Começar com 10 sugeridos" broke onto two lines, so only 24 notable players fit. It is now on one line, and 25 fit again (checked by the test).
- To test by hand: how the bench and the seventh list feel (only you can judge that). There is no live site yet (no Cloudflare keys), so there was no live check.
- Batches still waiting, all blocked: G (CT-22: the Supabase keys), H (CT-26: the 2027 market; CT-27: waits for CT-22; CT-28: your odds source; CT-29: the 2027 market; CT-30: waits for CT-27).

## 2026-12-09 — Batch H: none built (CT-26, CT-27, CT-30 newly blocked)

- Nothing built, so there is no new version and nothing to test by hand.
- Blocked CT-26: CT-1 found no list of the most selected players (it saw a 404 in the off-season). Someone has to look again when the 2027 market opens.
- Blocked CT-27 with a question for you: lineups are public, but the site is plain files refreshed by a timer, and each visitor's followed teams live only in their own browser. Do you want server code on Cloudflare that asks Cartola once per team per round (each name search would be a Globo call made by a visitor), or should it wait for accounts (CT-22)?
- Blocked CT-30: waits for CT-11 (your luxury reserve needs the bench) and CT-27.
- CT-28 and CT-29 were already blocked (odds source; minimum to valorize).
- No batch can be built now. Every Ready item waits for you: RULES.md (CT-11), the Supabase keys (CT-22), the odds source (CT-28), CT-27's question, or the 2027 market (CT-26, CT-29).

## 2026-12-09 — Batch G: CT-24

- Built CT-24 (v0.19.0): "Modo apresentação" (top right) makes the cards and the team bigger, hides every button that changes something (and the notepad and lessons, which are yours only), and refuses every change while on. Notes show or hide with the notes switch. The site's name and address sit on the board and on "Ver campo grande".
- The public name is still open, so the board shows "cartolakit" for now. It lives in one place, src/site.ts: tell me the name and it is one edit.
- Blocked CT-22: no Supabase keys yet. I wrote the clicks in SETUP.md, "Supabase and Google" (parts A to D). They are from my knowledge of those sites, not checked click by click. Part C also needs the Cloudflare address, which is not set up yet either.
- Blocked CT-23 (waits for CT-22) and CT-25 (waits for CT-23).
- To test by hand: whether presentation mode looks right on your own recording (only you can judge that). No live site yet (no Cloudflare keys), so there was no live check.
- Test fix after the push: CI failed the CT-24 test. It measured the whole card, which loses a row of buttons in presentation mode, so on CI it came out shorter. It now measures the player name. The app was fine.
- Batches still waiting: D (CT-11, CT-12 blocked), G (CT-22, CT-23, CT-25 blocked), H.

## 2026-12-09 — Batch F: CT-18, CT-19, CT-20, CT-21

- Built CT-18 (v0.15.0): every board belongs to a round. At the market's close it freezes: lists, notables, trust, team and Antes notes can't change (Ao vivo and Depois notes still can). The next round starts as a copy with empty notes. "Rodadas passadas" opens each closed round. In the off-season you plan round 1 of the next season.
- Built CT-21 (v0.16.0): a past round's "Jogos" tab shows its 10 games with final scores, kept in your browser so it works offline. Our timer now writes one small file per finished round (games plus every player's score); older ones are kept from the live site, so Cartola is asked about once per round.
- Built CT-19 (v0.17.0): "Resultado" shows your team on a pitch with each player's score, the captain × 1,5, the total, and a box for your summary. Left out: bench swaps and the luxury reserve line, since there is no bench yet (CT-11). Sharing waits for CT-23.
- Found by the CT-19 test: in the saved 2026 team, Cartola's team page gives the coach 9,15 but its round scores give 9,90 (the rule's formula also gives 9,90). So our total for that team is 108,10, not Cartola's 107,35. Noted in DATA.md; recheck with a 2027 team.
- Built CT-20 (v0.18.0): "Suas listas" shows each player's real score, marks a notable who beat someone on your list, and averages each trust level. Any Depois note can be flagged "Foi um erro?"; "Suas lições" lists them, and the latest 3 show beside the notepad.
- Test fix: CT-18's archive tests now open "Suas listas", since "Resultado" became the first tab.
- To test by hand: how the past-round pages read and feel (only you can judge that). Still no live site (SETUP.md).
- Batches still waiting: D (CT-11, CT-12 blocked), G, H.

## 2026-12-09 — Batch E: CT-17

- Built CT-17 (v0.14.0): click a club's name on a game or in the table. A window shows its last 5 and next 3 games in every competition, and two numbers: days of rest before this round's game and days until the next game. Each game shows them small too: "FLA 3d → 42d · CHA 8d → –".
- I took "days since the last game" to mean the rest before this round's game, not days since today. Tell me if you meant today.
- Games come from ESPN (as footykit does), copied by our timer every 6 hours (about 41 calls), never from the browser. ESPN's plain schedule jumps to 2027 for clubs that already have 2027 games, so the copy asks for the year by name (DATA.md).
- Fix found by the tests: the rest lines made the game boxes taller, so only 23 notables fit. Now it is one line and the boxes are tighter, so 25 fit again.
- Test fix: the table test sometimes pressed T before the page was listening. It now retries.
- To test by hand: whether the rest line and the window read well (only you can judge that). No live site yet (no Cloudflare keys, SETUP.md), so there was no live check.
- Batches still waiting: D (CT-11 and CT-12 blocked), F, G, H.

## 2026-12-09 — Batch E: CT-14, CT-15, CT-16

- Built CT-14 (v0.11.0): "Tabela" or the T key slides in the full table (points, games, wins, draws, losses, goal difference), computed from every 2026 result; each club shows this round's opponent, home or away. Clubs level on points keep Cartola's own order, so no tiebreak rule was written from memory; the computed places match Cartola's for all 20 clubs.
- Our copy now asks Cartola for each round's games, but only rounds not already finished in the live copy. Until the live site exists (SITE_URL), every 3-hour run asks all 38 rounds.
- Built CT-15 (v0.12.0): every game has a button: both clubs' X profiles and, for the games whose lineup comes out before the close, your listed players of each club to tick. Once a club has a tick, the others get "Não está na escalação"; a flagged player in the team offers "Trocar por <next out>". X addresses come from Wikidata and Remo's site; Mirassol has none I could check, so no link. Please check the list once (src/data/club-x.json).
- Built CT-16 (v0.13.0): the stadium shows when you open a game. No weather: Open-Meteo's free plan is non-commercial only (sites with ads or subscriptions count as commercial). Added as I-7.
- Fix (v0.13.1): CT-15's status word pushed notables onto two lines; the CT-7 test caught it.
- Not built: CT-17 (team window). It needs a new source (ESPN, as footykit uses) and this session hit half its context, so it is left for the next session.
- To test by hand: how the lineup box and the table panel feel (only you can judge feel). Batches still waiting: D (CT-11, CT-12 blocked), E (CT-17), F, G, H. Still no live site (SETUP.md).

## 2026-12-09 — CT-13 follow-up: the club's last 5 rounds

- Your answer: "last 5 rounds". Built (v0.10.0): the coach's card says, for example, "Jogadores do FLA nas últimas 5 rodadas: 3,98 pontos por jogo, em média".
- It counts the last 5 finished rounds (a round still being played does not count), every player of the club who went on the field, not the coach. Pointing at the line names the rounds.
- Our copy now reads those 5 rounds' scores too: 9 calls to Cartola every 3 hours instead of 4. If they do not answer, the card says "Ainda não temos os pontos das últimas rodadas." and the rest still updates.
- Tested against the saved 2026 scores, counted separately. Nothing to test by hand. Still no live site (`SETUP.md`).

## 2026-12-09 — Batch D: CT-10, CT-13

- Built CT-10 (v0.8.0): a pitch beside the rankings. Click a card (or its "+ Time") and he takes the first free place of his position; click him on the pitch and he leaves. Players in the team are marked in the lists. The formation switch keeps who fits and names who left; the rankings' starters line follows it. Price, "Você tem" (typed by you, 100 from the rules file) and what is left, red when over. "C" makes one captain (never the coach). Trust colours and "Escalação antes" show on the pitch; "Ver campo grande" shows it full screen (Esc to go back).
- A full position says so in words instead of pushing someone out. A drag on a card is not a pick (tested).
- Built CT-13 (v0.9.0): the coach's card says "FLA (1º) joga em casa contra VAS (17º)", and "Como ele pontua?" opens the rule in plain words, with its numbers (÷ 11, + 1 for a win) from the rules file.
- CT-13 left out: "the club's recent average player score". Our copy has only this round's market, not each club's scores per round, and the spec does not say how many rounds "recent" is. Want it, and over how many rounds? (The coach's own "Média" is already on his card.) The win odds wait for CT-28.
- Blocked: CT-11 (your answer on RULES.md), and now CT-12: whether a luxury reserve can be used needs the bench price rule, which RULES.md has not found, and its place is on CT-11's bench.
- Ideas added: none. To test by hand: how picking on the pitch feels (only you can judge feel).
- Batches still waiting: D (CT-11, CT-12 blocked), E, F, G, H. Still no live site: the Cloudflare steps in `SETUP.md`.

## 2026-12-09 — Batch C: CT-6, CT-7, CT-8, CT-9

- Built CT-6 (v0.4.0): six rankings of big cards you drag to reorder (numbers follow), a line under the starters with the next card marked "Próximo a entrar", and "Começar com 10 sugeridos" (top 10 averages among "Provável").
- The line uses Cartola's own default formation, 4-4-2 (`esquema_default_id` in its data), until the team's formation switch (CT-10) exists. CT-6's "next out who can't sit on the bench" label is not shown: the rules file has no bench price rule yet (`priceRule: null`); it comes with CT-11.
- Built CT-7 (v0.5.0): notables as one short line each (name, club, price, opponent); pointing at one opens his numbers. About 26 fit at 1920×911 while a ranking is short; with 10 big ranked cards above, about 12 fit and the rest scroll.
- Built CT-8 (v0.6.0): Alta / Média / Arriscado / none, a stripe plus a word; one click on the tag or C on the card. It follows the player between lists; the team side waits for CT-10.
- Built CT-9 (v0.7.0, fix v0.7.1): ✎ slides a card's note open under it; "Mostrar todas" / "Esconder todas"; Antes / Ao vivo / Depois follows the round by itself (Depois = every game that counts has its score) unless you pick one; a private notepad on the right.
- Ideas added: none. To test by hand: how dragging and the notes feel (only you can judge feel).
- Batches still waiting: D (CT-11 blocked), E, F, G, H. Still no live site: the Cloudflare steps in `SETUP.md`.

## 2026-12-09 — Batch B: CT-5

- Built CT-5 (v0.3.0): "Todos os jogadores", a list of all 783 players with name, club, position, price, average, games, last score, this round's game (home or away, opponent and his place) and status. Filters: name (as you type, accents ignored), position, club, price from / to, status; sort by average, price or last score, either way.
- Opens from "Ver todos os jogadores", from "+ Jogadores" on any of the six lists (already showing that position), or by clicking a game on the strip (only those two clubs). It stays open while you star or add players.
- Star = notables of his position; "Pôr na lista" = his position's list. A player is on one of the two at most: adding a notable to the list moves him there, and a listed player's star is greyed out. Both buttons undo with a second click.
- Until CT-6 and CT-7 build the real cards, the six lists show the chosen players as plain names (list first, then "Notáveis"). The watchlist has no screen of its own yet, so the browser opens from the lists only.
- Saved in your browser until sign-in (CT-22).
- Ideas added: none. Nothing to test by hand.
- Batches still waiting: C, D, E, F, G, H.

## 2026-12-09 — Batch B: CT-4

- Built CT-4 (v0.2.0): the strip of the round's ten games (home on the left, day and time in Brasília, each club's place in the table), the "Escalação antes do fechamento" mark on games that start up to 1 hour after the close (your answer), "Não conta na rodada" on games that do not count, and a countdown to the close.
- Pointing at a game lights its two clubs; the cards that light up come with CT-5, CT-6, CT-7 and CT-10, and clicking a game to filter the player browser comes with CT-5.
- Cartola's club data has no full club name ("FLA" in every name field), so the strip shows the 3-letter code everywhere.
- CT-5 is unblocked but not built: this session stopped at half its context (batch rule). Next "next batch" builds it.
- Ideas added: none. Nothing to test by hand.
- Still waiting: the Cloudflare steps in `SETUP.md`; no live version to check until then.
- Batches still waiting: B (CT-5), C, D, E, F, G, H.

## 2026-12-09 — Batch B: CT-3

- Built CT-3 (v0.1.0): the main screen in Portuguese with labelled places for the games, the six lists, the team, the notes and a side panel that opens and pins; a "não oficial" line; a plain message when our copy of Cartola's data is old or cannot load. 14 unit and 6 browser tests pass, all on the saved 2026 files.
- Cloudflare's own terms (read 2026-12-09): a money-making site is allowed on the free plan, plain files are free and unlimited, timers exist. Catch: a free site may not take card payments itself (in PROJECT.md).
- The data copy refreshes every 3 hours by a GitHub timer that republishes the site: Cloudflare's timer cannot change plain files, and serving the copy from server code would count every visit against the free limit.
- Blocked CT-4: the market closes 1 minute before the first game, so no game kicks off before the close and the lineup mark would never show. Question in the backlog: mark the games that kick off up to 1 hour after the close?
- Blocked CT-5: waits for CT-4 (its game filter needs the strip).
- Ideas added: none.
- You must do by hand: the steps in `SETUP.md` (Cloudflare account, two GitHub secrets, one click). Until then the site is not online, so there is no live version to check.
- Batches still waiting: B (CT-4, CT-5), C, D, E, F, G, H.

## 2026-12-09 — Batch A: CT-1, CT-2

- Built CT-1: Cartola's data answers with no login and still holds 2026. The whole season (38 rounds of games and player scores) is saved in `fixtures/2026/`; `DATA.md` has the nine answers and what the other repos offer.
- Built CT-2: `RULES.md` and `rules/cartola-rules.json` (16 tests pass). The official help front page is gone (404) and ge.globo blocks automated reading, so the newest official text is the 2024 Terms of Use; 2026 data confirms the budget (100), formations, captain ×1.5 and the coach formula (all 712 coaches).
- Not in the data: minimum to valorize (CT-29), most selected players (not seen off-season; recheck when the 2027 market opens, CT-26).
- Blocked: none new. CT-11 waits for you to read `RULES.md`; the reserve price rule and the luxury reserve tie rule were not found.
- Ideas added: none.
- You must check by hand: read `RULES.md` once and correct it (only you can).
- No version number: there is no app yet (CT-3 builds it), so no `/version.json` to check.
- Batches still waiting: B, C, D, E, F, G, H.
