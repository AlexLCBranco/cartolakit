# Feature backlog — cartolakit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are CT-1 and up: a new item takes the highest CT number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; CT is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

Read `PROJECT.md` first: what the site is, who it is for, what it must not become, and what Claude chat could not verify.
Launch line: the Brasileirão starts on 2027-01-27. Batches A to G should be live before that day. CT-18 (the freeze at market close) must be live before round 1 locks: a round that was not saved cannot be recovered.

## Ready

### CT-1 — Check what Cartola's data gives us, and keep a copy of 2026
**In short:** Nothing changes on screen: a written answer to "can we read Cartola's data, and what is in it", plus a saved copy of the 2026 season before it is wiped.
**Batch:** A

From the owner, 2026-12-09: "lets plan out that cartola helper man it starts on january 27th this is designed for the public not necessarily me". Claude chat could not reach Cartola's data (blocked from there), so every item below rests on this check. Run it from the owner's PC.
- Call Cartola's unofficial public data with no login. Base `https://api.cartola.globo.com`; these paths are from Claude chat's memory and may be wrong, find the right ones: `/mercado/status`, `/atletas/mercado`, `/partidas`, `/clubes`, `/atletas/pontuados`, `/mercado/destaques`, `/time/id/<id>`. A few dozen requests in all, not more.
- Write `DATA.md`. For each question: yes / no / partly, the address used, and one real example.
  1. Is the data reachable today, and does it still hold the 2026 season?
  2. Players: price, average, games played, last score, position, club, status (probable / doubt / out)? Is "minimum to valorize" in the data? (Chapeleiro lists it under "Cartola's numbers", so it may be.)
  3. Fixtures: kickoff time, stadium, each club's league position, which games count for the round?
  4. Standings: in the data, or must the app compute them from results?
  5. Most selected players: is there a feed, and can it be read while the market is open?
  6. Any team's lineup once the market has closed, with no login: starters, bench, captain, luxury reserve, per round? How is a team found (search by name)?
  7. Final score per player per round, and whether a bench swap happened in a team.
  8. Does a player's status change in the last hour before kickoff, when clubs post lineups? If the off-season cannot show it, say so: it is rechecked in round 1.
  9. Any limit on calls? (The browser must never call Cartola directly: CLAUDE.md, "Cartola's data".)
- Save every response used under `fixtures/2026/` (tests run on these files, never on live data). If 2026 is still served, save the whole season: every round's player scores and fixtures. What is not saved now is gone when the 2027 market opens.
- Also answer in `DATA.md`, by reading the owner's other repos on GitHub (read only, change nothing there):
  - footykit: where do its matches come from? Does that source cover Brazilian clubs in every competition (Brasileirão, Copa do Brasil, Libertadores, Sul-Americana, state leagues), the Brasileirão table and stadiums? Can cartolakit use it too (CT-17, CT-14, CT-16)?
  - boardkit: can its lists-and-cards drag and drop be reused here, or is a fresh build in the same style simpler (CT-6)?
  - calendarkit and footykit: where is the Slate's PRE / LIVE / POST notes code (CT-9 copies its behaviour)?
  - Which stack do footykit and calendarkit use (CT-3 uses the same), and where do the owner's apps save data today? Does any of them have sign-in (CT-22)?
- If Cartola's data cannot be reached at all: stop, say so in the first line of the report, and build nothing else.
- Tests: none (no app code). The report gives the nine answers in one line each.

### CT-2 — The rules, written down from Cartola's own pages
**In short:** Nothing changes on screen: one file with every Cartola rule the app must obey, each with its source, for the owner to check once.
**Batch:** A

From the owner, 2026-12-09: "u gotta know how the subs happen man"; "if u dont know how the coach works then ggs"; "about the coach they get one or two points if the team wins anjd i have no idea if its the average of the 11 best players or if it includes every sub". Claude chat only read unofficial pages, so nothing below is settled.
- Write `RULES.md` from Cartola's official help and rules pages (start at `https://ajuda.globo/cartola/`), not from memory and not from this item. One plain line per rule, with the link and the date read. A rule found only on an unofficial page is marked "unofficial".
- It must cover: the team (11 players and a coach, the budget), the list of formations, the captain, the bench (how many, the price rule, when a reserve comes in, what happens when he did not play either, what it does to the budget), the luxury reserve (who can be one, whom he replaces, ties), how the coach scores (average of which players, the win bonus), when the market closes, and what is public about price changes.
- What Claude chat found on 2026-12-09, each to be confirmed or corrected:
  - Seven formations; 100 cartoletas at the start of 2026; captain scores 1.5 times.
  - Bench: optional, one reserve per position of the formation (up to five, four with no fullbacks). A reserve cannot cost more than the cheapest starter of his position. He comes in only when the starter never entered the pitch; a starter who played a few seconds keeps his score. The swap happens once the games' scores are final, and the price difference goes back to the budget.
  - Luxury reserve: one bench player; he replaces the lowest-scoring starter of his own position, only if he scored more. Tie between two starters: the captain is the one replaced (2025 rule).
  - Coach: the average of every player his club used in the match (starters and substitutes), plus 1 point if the club wins (since 2023; the owner remembers "one or two").
  - Price changes: in 2026 based on the player's current price, no longer carried over from round 1. The formula is not published; players work it out after the market opens.
- Put the team-building rules in one settings file the app reads (formations, bench size, the price rule, the captain's multiplier, the luxury reserve), so the 2027 rules are a change to that file and not to the code.
- End `RULES.md` with a "Not found" list.
- When this ships, the owner reads `RULES.md` once and corrects it. CT-11 waits for that.
- Tests: none for the document; the settings file has a test that every formation adds up to 10 outfield players and a goalkeeper.

### CT-3 — The site's skeleton: Portuguese, one screen, a timed copy of Cartola's data
**In short:** The site opens in Portuguese on one screen with the places for the rankings, the team, the games and the notes, fed by our own copy of Cartola's data.
**Batch:** B

From the owner, 2026-12-09: "im not looking to substitute the website completely i want to create a better interface where people plan out their teams as a starter"; "its in portuguese of course i did shit in english but there cant be english on the website"; "i always had that btab open so i was always looking at my options my team the slate the odds the standings my notes".
- Same code stack and project layout as footykit (CT-1's answer), with this repo's own `scripts/check-lists.mjs`, `/version.json`, version bump and tests as CLAUDE.md asks.
- Hosting is Cloudflare's free plan, not Vercel (owner, 2026-12-09: "vercel is way too expensive for a brazilian only thing"; asked whether to write down "Cloudflare for hosting, Supabase for accounts": "yeah write it somewhere cause ill just end up forgetting"). Reasons and what is unchecked: PROJECT.md, "Hosting". Before setting it up, read Cloudflare's own terms and confirm the free plan allows a site that earns money and has a scheduled timer; if either is not true, stop and add a `Blocked:` line with the question.
- The copy of Cartola's data is published as plain files, so a visit costs no server request (plain files are free and unlimited on Cloudflare; server code is capped at 100,000 requests a day). The timer that refreshes the copy is Cloudflare's if the free plan has one, otherwise a free GitHub scheduled job.
- Write `SETUP.md`: the exact clicks the owner must do once (create the Cloudflare account, connect this repo), in plain words. Anything only the owner can do is listed in the report.
- Every word on screen is Brazilian Portuguese: buttons, empty states, errors, page titles, link previews. Code, comments and these lists stay in English. A test fails if a known English word shows on a page.
- Cartola's data is copied by our server on a timer and every visitor is served from that copy (CLAUDE.md, "Cartola's data"). When the copy is old or Cartola is down, the page says so in plain words and shows the last copy.
- One main screen, no page switching while planning: a thin strip of the round's games on top (CT-4), the ranking lists (CT-6), the team (CT-10) and the notepad (CT-9) all in view at the owner's full-size window, and a side panel that opens and can be pinned (CT-14). This item draws the frame with empty, labelled places.
- A small "não oficial" line: the site is not Globo's and says so.
- Page titles change with the page (owner's rule for every app).
- Until CT-22, everything a visitor makes is saved in his browser.
- Tests: the page loads from the fixtures with no network; the stale-copy message shows when the copy is old; no English on screen.

### CT-4 — The round's games, always on screen
**In short:** A thin strip across the top shows the round's ten games at all times, with kickoff, each club's place in the table, and a mark on the games whose lineups come out before the market closes.
**Batch:** B

From the owner, 2026-12-09: "i would have a better version of the slate always on the screen so im always looking at it"; "the first games of the round have lineups guaranteed cause lineups are released one hour ish before the game starts".
- One compact chip per game: home × away (home on the left), day and time, each club's league position.
- "Escalação antes do fechamento": a mark on every game that kicks off before or at the market's close, worked out from the kickoff times alone.
- Games that do not count for the round are shown as such (in 2026 some rounds had 7 or 8 valid games).
- Pointing at a game lights up that game's players in the rankings, the watchlist and the team. Clicking it filters the player browser to those two clubs (CT-5).
- The countdown to the market's close is always visible beside the strip.
- Tests: the mark is on exactly the games at or before the close; hover lights the right cards; a game that does not count is labelled.

### CT-5 — Player browser with a star
**In short:** A fast list of every player where one click on a star sends him to your notable players and another sends him straight into a ranking.
**Batch:** B

From the owner, 2026-12-09: "notable players power rankings that i guess the user would select by favoriting players while scrolling through them in a cartola similar player selecting interface or something better that u could come up with".
- Opens from any ranking or the watchlist and stays open: starring ten players in a row never closes it.
- Each row: name, club, position, price, average, games, last score, next opponent with home or away and the opponent's league position, status.
- Filters: position, club, price range, status. Sort by price, average or last score. Typing a name filters at once. Clicking a game on the strip (CT-4) shows only those two clubs.
- Star = add to the watchlist (CT-7). A second button = add to that position's ranking (CT-6). Players already on a list are marked, so nobody is added twice.
- Tests: star then unstar; the filters together; a player already ranked shows as ranked.

### CT-6 — Power rankings: six lists you drag
**In short:** Six lists side by side, one per position plus the coach, where you drag players up and down to rank them, with a line showing who starts and who is next out.
**Batch:** C

From the owner, 2026-12-09: "raking them with a boardkit like list system i think that has potential"; "so there are 5 major positions plus a coach right those were the 'power rankings'"; "i made them in excel so a boardkit type list would facilitate a lot of shit and moving around and prettyness"; "i had a next out feature for every position". Asked if "next out" is the first ranked player who did not make the eleven: "thats what i meant yeah".
- Lists: goleiro, laterais, zagueiros, meias, atacantes, técnico. Reuse boardkit's drag and drop if CT-1 says it can be; otherwise the same feel.
- A card shows the numbers of a browser row (CT-5). Drag to rerank; the position numbers update on their own. Cards drag between a ranking and its watchlist (CT-7).
- Lists start empty, with one button "começar com 10 sugeridos" (Claude's proposal: the ten highest averages among probable starters of that position; the owner did not object).
- The line: above it are the starters, as many as the formation uses for that position; the first card under it is labelled next out ("próximo a entrar"). Changing the formation (CT-10) moves the line.
- A next out who could not sit on the bench (CT-11's price rule) says so on his card.
- Ranked cards are big enough to read in a screen recording (CT-24).
- Tests: dragging reorders and renumbers; the line follows the formation; the next out label is on the right card.

### CT-7 — Notable players: a bigger list under each ranking
**In short:** Under each ranking there is a larger, compact list of players worth watching, which you move in and out of the ranking by dragging.
**Batch:** C

From the owner, 2026-12-09: "i would have a secondary way larger list with players that i were worth mentioning fopr research cause i would insert their scores later on".
- One watchlist per position, filled from the star (CT-5) or by dragging a ranked card down.
- Compact cards (name, club, price, opponent) so about thirty fit on screen; pointing at one shows the full numbers.
- The scores the owner typed in by hand come by themselves after the round (CT-20).
- Tests: drag both ways; a starred player lands in the right position's list.

### CT-8 — How much you trust each pick
**In short:** Every card can be marked with how much you trust it, shown as a colour and a word.
**Batch:** C

From the owner, 2026-12-09: "on that list i had used colors of font and cell to mean like level of trust i had in that pick".
- Three levels (Claude's proposal; the owner did not say how many he used): alta, média, arriscado, and none.
- One click or one key on the card cycles the level; no menu.
- Shown as a coloured stripe and a short word, never colour alone (it must read on a compressed video and for colour-blind viewers).
- The level follows the player everywhere he shows: ranking, watchlist, team, luxury list.
- Tests: cycling; the level shows on the team for a ranked player.

### CT-9 — Notes: Pre / Live / Post on every card, and a notepad to yourself
**In short:** Every player card and a notepad on the main screen can hold three notes, before, during and after the round, shown and hidden smoothly.
**Batch:** C

From the owner, 2026-12-09: "smooth descriptionswith hide and show are a must if that wasnt obvious"; "i had like a place where i would write shit to myself inside the power rankings tab"; "the notes thing should have the pre live post feature thing thats very useful".
- Read how the Slate's PRE / LIVE / POST notes work in the owner's code (CT-1 says where) and match that behaviour; do not invent another.
- Card notes: three slots per card. Closed by default with a small mark on cards that have one; a click opens it and the cards below slide down (nothing is covered). Typing is on the card, no pop-up, saved by itself.
- One switch for the whole board: show all notes / hide all, and which slot shows (Pre / Live / Post).
- The slot follows the round by default: Pre while the market is open, Live once it closes, Post when the round's scores are final. It can be switched by hand.
- The notepad: one always-visible box on the main screen with the same three slots. It is private: it never shows on a shared link (CT-23).
- A note belongs to the player card, so the ranking, the team and the luxury list show the same note.
- Tests: open and close do not move anything but the cards below; show all / hide all; the default slot for each phase of the round.

### CT-10 — Your team on a pitch, live as you pick
**In short:** A pitch beside the rankings shows your team at all times: click a ranked player and he is on it, with the formation, the money left and the captain.
**Batch:** D

From the owner, 2026-12-09: "a live lineup in the style of the cartola app with the field and the positions with the picks"; asked what "live" meant: "yeah live as u pick".
- Pinned beside the rankings, both in view at once. Click a card: the player takes the first free place of his position. Click him on the pitch: he leaves. Players in the team are marked in the lists.
- Formation switch with the formations from the rules settings (CT-2). A change keeps everyone who still fits and says who did not.
- Always shown: the team's price, the budget and what is left; red when over. The budget is typed by the user (it differs per person), 100 by default at the start of a season.
- Captain: one click on a player on the pitch.
- The trust colour (CT-8) and the lineup mark (CT-4, CT-15) show on the pitch, so the risky places of the team are seen at a glance.
- A full view of the pitch that looks good as the last shot of a video (CT-24).
- Not in this item: live scores during the round.
- Tests: place and remove; over budget turns red; formation change keeps who fits; one captain only.

### CT-11 — The bench, with the price rule checked for you
**In short:** The bench has its own place by the pitch, and the app tells you at once when a reserve breaks Cartola's price rule.
**Batch:** D
Blocked: has the owner read `RULES.md` and said the bench and luxury reserve rules in it are right? waits for cartolakit CT-2

From the owner, 2026-12-09: "the bench has to get an individual space cause its not necessarily the next player out because of the price rules"; "that changes with whatever rules cartola apllies for the bench".
- A bench area with one place per position of the formation and a mark for the luxury reserve. Nothing is placed there automatically.
- Clicking an empty bench place lists that position's players in the user's ranking order; the ones the price rule excludes are greyed, with the reason in words.
- Changing a starter can make a reserve break the rule: his place turns red at once, with the reason.
- Every rule comes from the settings file of CT-2, never from the code.
- Tests: one per bench rule in the settings file; a starter change that breaks a reserve.

### CT-12 — Luxury reserve ranking
**In short:** A seventh list where you rank your candidates for the luxury reserve, from any position, and see which ones your current team allows.
**Batch:** D

From the owner, 2026-12-09: "i had a rl power rankings to decide how to use that thing dont know how to implement that smoothly here"; "i knew it was either gonna be a middle guy or an attack guy so i just ranked them"; "some dumbass people use it for whoever they in doubt the most like fullbacks which is stupid but sometimes it randomly pays off".
- A list "Reserva de luxo" beside the six, mixing positions; each card has a position tag. A filter shows one position at a time.
- An "RL" button on any player card adds him. He stays in his position's ranking too: one card in two places (same note, same trust).
- Each card says whether he can be used with the current team (the bench price rule) and names the starters of his position, since he can only replace the lowest scorer among them. It also names the reserve he would push off the bench.
- The first usable card is offered for the luxury place on the bench (CT-11); one click accepts. Nothing is automatic.
- Any position is allowed.
- Tests: usable / not usable follows the team; the same card edited in one list changes in the other.

### CT-13 — The coach card
**In short:** A coach's card shows what his score depends on: his club, the opponent, home or away, and whether the club is expected to win.
**Batch:** D

From the owner, 2026-12-09: "about the coach they get one or two points if the team wins". The coach scores from his whole club's players and the result (CT-2), so choosing a coach is choosing a club and a result.
- The card shows: club, opponent with league position, home or away, and the club's recent average player score if CT-1 says the data allows it.
- The win odds for that game show here once CT-28 exists.
- The rule itself is one tap away in plain Portuguese, from `RULES.md` (CLAUDE.md, "A 5-year-old must understand it").
- Tests: the card names the right opponent and home / away.

### CT-14 — Side panel with the league table
**In short:** A panel that slides in with the full league table and can be pinned open; the opponent's place in the table already shows beside every club name.
**Batch:** E

From the owner, 2026-12-09: "league standings on the screen too"; after Claude said a permanent table would shrink the rankings: "ok fine a tab and an odds tab with just the mls".
- A side panel with tabs. First tab "Tabela": position, club, points, games, wins, draws, losses, goal difference; the round's games are marked in it.
- Opens and closes with one click or key; remembers the last tab; a pin keeps it open beside everything on a wide screen.
- The second tab (odds) comes with CT-28; until then there is one tab and no empty tab.
- Source: Cartola's data or computed from results, or footykit's table (CT-1's answers).
- Tests: open, close, pin; the table's points add up from the fixtures.

### CT-15 — Who is confirmed to start
**In short:** Each player shows whether he is expected to play, and in the last hour you can tick who really starts, club by club, with one click to the club's own lineup post.
**Batch:** E

From the owner, 2026-12-09: on his trust colours, "and if lineups were available"; asked where he got confirmed lineups: "twitter posts from actual teams".
- Status from Cartola's data on every card: provável, dúvida, fora (the words Cartola uses).
- Confirmed starters are ticked by hand: X's data is paid and clubs post lineups as images. If CT-1 (question 8) finds Cartola's data updates in the last hour, use it and keep the manual tick as a correction.
- Tick by club: open a club from the strip, see the user's ranked and watchlisted players of that club, tick who starts in one pass. Anyone not ticked is flagged on the board and on the team.
- Each game on the strip links to both clubs' X profiles (a list of the 20 addresses kept in the repo, checked by hand once).
- The app asks for ticks only on games that kick off before the market closes (CT-4's mark).
- A starter flagged as not playing points to the next out of his position (CT-6) as the swap; one click accepts.
- Tests: tick by club; a not-ticked starter is flagged; the swap offer names the next out.

### CT-16 — Stadium and weather on each game
**In short:** Opening a game on the strip shows where it is played and the forecast for kickoff.
**Batch:** E

From the owner, 2026-12-09: "with extra information like stadium and weather and ref but ref isnt as important as it used to be" (the referee is I-2).
- Stadium: from Cartola's fixtures or footykit's source (CT-1).
- Weather: Open-Meteo has a free forecast with no key (from Claude chat's memory). First read its terms for a public site that will earn money one day (PROJECT.md, "Money"): if that is not allowed on the free plan, ship the stadium only, say so in the report and add the weather to `IDEAS.md`. Forecast only for games within the days the forecast covers; before that, show nothing.
- The forecast is fetched by our server on a timer, like Cartola's data.
- Tests: a game far away shows no forecast; the weather call is never made from the browser.

### CT-17 — Team window: has this club been playing, and what comes next
**In short:** Clicking a club shows its last and next games in every competition, with how many days of rest it has.
**Batch:** E

From the owner, 2026-12-09: "now i would have team windows like the footykit thing on every game"; asked what he looked at: "if the team played who they played what league did they play stuff like that".
- Read footykit's team window first and match its look where it fits.
- Last five games: date, opponent, competition, score, home or away. Next three games, also in every competition.
- Two numbers on top, plain facts with no prediction: days since the last game, days from this round's game to the next one. The same two numbers show small on the game's chip (CT-4).
- Cartola only knows the Brasileirão: this needs the source CT-1 found for all competitions. If `DATA.md` says there is none that is free, do not build: add a `Blocked:` line with the question for the owner.
- Tests: rest days from the fixtures; a midweek cup game shows between two league games.

### CT-18 — The round is frozen when the market closes
**In short:** When the market closes, your rankings, notable players, trust marks, Pre notes and team for that round are saved as they were and can no longer be changed.
**Batch:** F

From the owner, 2026-12-09: "when the round was done the whole thing would get saved for future reference u know". Must be live before round 1 of 2027 locks.
- Every board belongs to a round. At the market's close that round's board becomes read-only, as it stood at the last change before the close (changes carry their time, so a browser that was shut at the close still freezes right).
- A new board opens for the next round, starting as a copy of the last one (rankings, watchlists, team), with trust marks kept and notes empty.
- Past rounds are listed and open as an archive page (CT-19 to CT-21 fill it).
- Tests: a change made after the close is refused; the frozen board equals the state at the last change before the close; the next round starts as a copy.

### CT-19 — Results page: how your round went
**In short:** After the round, a page shows your team on the pitch with every score, the captain's bonus, any bench swap, your total, and a space to write your own summary.
**Batch:** F

From the owner, 2026-12-09: "1st tab = results which was a screenshot of my lineup with the scores and whatever i decided was funny to insert in there to summarize how i did".
- The frozen team with each player's final score from Cartola (shown, never computed by us), the captain's multiplied score, bench swaps that happened, and the total.
- A free text box for the owner's summary: text and emoji (images are I-3).
- One line on the luxury reserve: did he come in, whom he replaced, points gained (CT-30 adds the season view).
- This page can be shared like a ranking (CT-23).
- Tests: the total equals Cartola's total for a saved 2026 team from the fixtures.

### CT-20 — Round review: your rankings next to what happened, and your mistakes
**In short:** After the round, every ranked and notable player shows his real score beside where you put him, and you can flag a decision as a mistake so it is listed with your lessons.
**Batch:** F

From the owner, 2026-12-09: "all i had was their description of why they were there and the score they got that i inserted manually after the round was done"; "when i fucked up i made it explicit so that i would learn from that mistake but thats subjective".
- The frozen rankings and watchlists with each player's score filled in by itself. A notable player who outscored a ranked one stands out.
- Trust levels show too, so the user sees over time whether "alta" beat "arriscado".
- The Post note (CT-9) of any card can be flagged "erro" with one click. A "lições" page lists the flagged notes across rounds, newest first; the latest few show beside the notepad while planning. Nobody has to use it.
- Tests: scores land on the right cards; a flagged note shows on the lessons page.

### CT-21 — The round's games with their results
**In short:** The archive of a round keeps its ten games with the final scores.
**Batch:** F

From the owner, 2026-12-09: "2nd tab was the slate with the results".
- The strip of CT-4 for that round, with final scores, saved with the round.
- Tests: an archived round shows its scores with the network off.

### CT-22 — Sign in and keep your boards
**In short:** You sign in with Google and your rankings, notes and past rounds are kept on any computer.
**Batch:** G
**Answered (2026-12-09):** Which service keeps the accounts and the saved boards? → Supabase's free plan with Google sign-in (Claude chat's proposal after checking prices; owner: "yeah write it somewhere cause ill just end up forgetting").

From the owner, 2026-12-09: "logins would be nice".
- First, add to `SETUP.md` the exact clicks the owner must do once: create a free Supabase project, create the Google sign-in key, and where to paste the keys. If the keys are not there when this item is built, stop and add a `Blocked:` line asking for them.
- Supabase's free plan (checked 2026-12-09 on third-party pages): 0.5 GB of data, 50,000 monthly users, and a project with no activity for a week is paused until someone resumes it by hand. Add a small scheduled ping so it never pauses in the off-season, and a test that the ping exists.
- The browser talks to Supabase directly for saving and sharing, so those do not use Cloudflare's server quota.
- Google sign-in only: no passwords are ever stored by us.
- Signed in: everything saved in the browser so far moves to the account, and nothing is lost.
- Not signed in: the site still works and saves in the browser; opening a shared link never needs sign-in.
- Tests: local boards move to the account once; sign out and back in shows the same boards.

### CT-23 — Share a ranking by link
**In short:** Any board or results page gets a link that anyone can open without signing in, with a button to copy the board and make it theirs.
**Batch:** G

From the owner, 2026-12-09: "great for youtubers making their videos means free marketing right". This is how a creator's viewers become users.
- "Compartilhar" gives a link to a read-only copy of the board as it is now: rankings, notable players, trust marks, team, and the Pre notes on cards. The notepad is never included.
- The viewer's page has one clear button, "copiar para mim": the board becomes his own, editable.
- The link shows a proper preview (title, round, the sharer's chosen name) when pasted in a chat or a video description.
- Needs CT-22's storage (a link must be kept on the server).
- Tests: the notepad is not in the shared copy; "copiar para mim" makes an editable board; the link opens with no sign-in.

### CT-24 — Made to be shown on video
**In short:** A clean presentation look for screen recordings, with the site's name and address readable on the board.
**Batch:** G

From the owner, 2026-12-09: "i watched youtubers make videos and they dont use a nice interface with ranking players for the public"; "i watched the biggest ones and the quote cArToLa team and they just use their actual interface".
- A "modo apresentação" switch: bigger cards, no edit controls in view, notes shown or hidden with the CT-9 switch.
- The site's name and address sit on the board itself, readable in a compressed recording. The public name is not chosen yet (PROJECT.md, "Open decisions"): keep it in one place so it changes in one edit.
- The pitch (CT-10) has a full view good enough to be a video's closing shot.
- Tests: in presentation mode no edit control is visible; the name comes from the one setting.

### CT-25 — On a phone: open a shared ranking and pick a team from it
**In short:** On a phone the site does one job well: open a ranking someone shared, pick your team from it within formation and budget, and copy it into Cartola.
**Batch:** G

From the owner, 2026-12-09: "since this is a planning tool i think t5he phone option will be very limited"; "the website or app whatever loses a lot of value if used on the phone but thats the case of almost every website anyway". Most taps on a link under a video come from phones.
- A shared link (CT-23) opens cleanly on a phone: one position at a time, cards readable, notes one tap away.
- Pick a team from the ranked players with formation and budget; reorder with up / down buttons, no dragging.
- A last screen lists the team in Cartola's own order, to copy into Cartola by hand.
- Building rankings from zero, the watchlists and the archive stay desktop.
- Tests: at a phone's width nothing scrolls sideways; a team can be picked with taps only.

### CT-26 — Most selected players of the round
**In short:** The round's archive keeps the list of the most selected players, saved by itself.
**Batch:** H

From the owner, 2026-12-09: "4th tab was the most selected players which were screenshots of the tab cartola had for it for every day of the week but that became just a screenshot of the final most selected players".
- If CT-1 (question 5) found a feed: save it at the market's close into the round's archive. If it can be read while the market is open, save it once a day too and show the day-by-day change (it costs nothing extra on the timer).
- While planning, a small mark on a card says how selected the player is.
- If there is no feed: do not build; add a `Blocked:` line saying so.
- Tests: the saved list shows in an archived round with the network off.

### CT-27 — Teams you follow
**In short:** You keep a list of other people's teams, friends, rivals, well-known players, and each round's archive saves what they picked and scored.
**Batch:** H

From the owner, 2026-12-09: "5th tab was screenshots of teams that i thot were relevant so the main cartola players my friends and whoever i was directly competing against".
- Add a team by searching its name (if CT-1, question 6, found a public search and lineups with no login). After the market closes, each followed team's lineup, captain, bench and score is saved into the round's archive.
- Importing a whole league needs a Globo login: that is I-4.
- If CT-1 found lineups are not public: do not build; add a `Blocked:` line saying so.
- Tests: a followed team's saved lineup shows in the archive from the fixtures.

### CT-28 — Odds tab: who is expected to win each game
**In short:** A second tab in the side panel shows the win / draw / win odds of the round's ten games, and nothing else.
**Batch:** H
Blocked: may a free odds source be shown on a public site? Claude chat proposes The Odds API's free plan (500 requests a month and Brazil's Série A, from memory, unchecked): the owner would need a free key, and its terms must allow public display on a site that will earn money one day (PROJECT.md, "Money"). Or wait for the paid odds API the owner plans for his other apps?

From the owner, 2026-12-09: "u mean that pulling the ml odds inst gonna be free"; "an odds tab with just the mls".
- Ten games, each with home, draw, away, in decimal. No totals, no handicaps, no bookmaker comparison.
- Fetched by our server a few times a day (about 100 to 200 requests a month), never from the browser.
- The coach card (CT-13) shows his club's win odds from the same copy.
- Tests: the tab shows ten games from a saved response; the fetch count per day is capped.

### CT-29 — Minimum to valorize on every card
**In short:** Every player card shows how many points he needs for his price to go up.
**Batch:** H
Blocked: is the number in Cartola's own data (CT-1, question 2)? If it is not, this waits until the 2027 market opens and the formula has been worked out. waits for cartolakit CT-1

From the owner, 2026-12-09: other apps give for free "the minimum for a player to go up in value which is a feature where the user has to pay the actual cartola company to get that information on the cartola website"; "the valorisation formula people tryna figure it out once cartola makes the first round available for people to start making their teams".
- If the number is in the data: show it on cards and in the browser, and let the browser sort by it.
- If not: the formula lives in one replaceable place with the date and source of the formula written beside it, and the card says "estimativa". A wrong number is worse than none: no formula, no number.
- Tests: with a saved 2026 round, the shown number matches the data (or the formula's known examples).

### CT-30 — Did the luxury reserve pay off, over the season
**In short:** A season view counts how often your luxury reserve came in and how many points it gained, by position.
**Batch:** H

Claude's proposal on 2026-12-09 after the owner said of using it on fullbacks "which is stupid but sometimes it randomly pays off"; the owner did not object.
- From the archived rounds (CT-19): per position, how many times the luxury reserve came in and the points gained in total.
- The same line for followed teams (CT-27) if their saved lineups say who the luxury reserve was.
- Tests: the totals add up from three archived rounds in the fixtures.
