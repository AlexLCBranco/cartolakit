# Cartola's data — what we can read (CT-1)

Checked from the owner's PC on 2026-12-09, with no login, against `https://api.cartola.globo.com`.
About 100 requests in all, most of them to save the 2026 season (below). The season was over
(`game_over: true`, round 38 of 38), so anything that only exists while the market is open could not be seen.

Every response used is saved under `fixtures/2026/` (tests run on these files, never on live data).

## The nine answers

| # | Question | Answer | Address | Example |
|---|---|---|---|---|
| 1 | Reachable, and still 2026? | **Yes** | `/mercado/status` | `"temporada":2026,"rodada_atual":38,"game_over":true,"times_escalados":648619` |
| 2 | Player numbers | **Yes**, except minimum to valorize (**no**) | `/atletas/mercado` | Brítez: `preco_num 5.02, media_num 3.15, jogos_num 14, pontos_num 1.5, posicao_id 3, clube_id 287, status_id 7` |
| 3 | Fixtures | **Yes** | `/partidas/<round>` (`/partidas` = current round) | `"partida_data":"2026-12-02 21:30:00","local":"Maracanã","clube_casa_posicao":1,"clube_visitante_posicao":20,"valida":true` |
| 4 | Standings | **Partly**: each club's position only | `/partidas/<round>` | `clube_casa_posicao`, `aproveitamento_mandante: ["v","v","e","e","e"]` (last five) |
| 5 | Most selected players | **Not seen** (off-season) | `/mercado/destaques` → 404 | `/auth/mercado/destaques` → 401 "Usuário não autorizado" |
| 6 | Another team's lineup, no login | **Yes** | `/times?q=<name>`, `/time/id/<id>/<round>` | `capitao_id 80287, reserva_luxo_id 102928, esquema_id 3`, 12 `atletas`, 5 `reservas` |
| 7 | Final score per player per round; bench swap | **Yes** for scores; **partly** for swaps | `/atletas/pontuados/<round>`, `/time/id/<id>/<round>` | see below |
| 8 | Status changes in the last hour | **Not seen** (off-season): recheck in round 1 | `/atletas/mercado` | — |
| 9 | Limits on calls | **None seen** | response headers | `Cache-Control: max-age=60`, `X-Cache-Status: HIT`; no rate-limit headers in ~100 calls |

## Details

### 1. Reachable
`/mercado/status` answered 200 with `temporada 2026`, `rodada_atual 38`, `rodada_final 38`, `game_over true`,
`cartoleta_inicial 100`, and the last close (`fechamento`: 2026-12-02 21:29). Sending a plain browser User-Agent
was enough; no key, no cookie.

### 2. Players — `/atletas/mercado`
783 players. Fields on every player (all of them, nothing else):
`atleta_id, apelido, apelido_abreviado, nome, slug, foto, clube_id, posicao_id, status_id, preco_num, media_num,
jogos_num, pontos_num (last score), variacao_num (last price change), entrou_em_campo, scout (counts per action),
rodada_id, craque`.
- Positions (`posicoes`): 1 Goleiro, 2 Lateral, 3 Zagueiro, 4 Meia, 5 Atacante, 6 Técnico.
- Status (`status`): 2 Dúvida, 3 Suspenso, 5 Contundido, 6 Nulo, 7 Provável.
- Coaches are players with `posicao_id 6`; their `scout` holds `V` (wins), e.g. Pedro Emanuel `"scout":{"V":9}`.
- **Minimum to valorize: not in the data.** No field for it. Checked with the market closed for the season; it is
  worth one look when the 2027 market opens, but nothing suggests it appears then (CT-29).
- This file holds only today's prices. Past prices per round are not in it (a team's lineup for a past round,
  question 6, does carry that round's price for its 12 players).

### 3. Fixtures — `/partidas/<round>`
10 games per round, each with `partida_data` and `timestamp` (kickoff), `local` (stadium), `clube_casa_id`,
`clube_visitante_id`, `clube_casa_posicao`, `clube_visitante_posicao`, `placar_oficial_mandante/visitante`,
`aproveitamento_mandante/visitante` (last five: v/e/d), `valida` (counts for the round or not) and a link to ge.globo.
Games that did not count in 2026: rounds 2, 3, 27, 31–36 (1 each), 5 (2), 4 and 37 (3), 19 and 21 (4).
`/rodadas` gives each round's start and end; `/mercado/status` gives the market close (`fechamento`).

### 4. Standings
Only each club's position (`clube_*_posicao`) and its last five results are in `/partidas`. Points, wins, goals
are not: the full table must be computed from the results (`placar_oficial_*` of every game, all saved).
Note: a game that "does not count" for Cartola still has a result and still counts in the league table
(e.g. round 4: 2–0 at Fonte Nova, `valida false`).

### 5. Most selected
`/mercado/destaques` answered 404 and `/mercado/selecao` 404; `/auth/mercado/destaques` needs a login (401).
With the market closed for the season this cannot be told apart from "the feed only exists while the market is
open". `/mercado/status` does give the number of teams sent (`times_escalados`). `/pos-rodada/destaques` gives only
the best team of the round and the average score. **Recheck when the 2027 market opens** (CT-26).

### 6. Any team's lineup
- Find a team by name: `/times?q=<text>` (no login) gives up to 40 teams with `time_id` and name.
- Lineup for a round: `/time/id/<time_id>/<round>` gives `atletas` (11 players + coach, each with that round's
  score and price), `reservas` (bench), `capitao_id`, `reserva_luxo_id`, `esquema_id`, `pontos`.
  Worked for rounds 1, 5 and 38 of 2026. Whether it answers before the round's games end (market closed,
  games still on) was not seen: recheck in round 1.
- Team and owner names are personal data. The saved example `fixtures/2026/time/exemplo_rodada5.json` has them
  removed.

### 7. Scores and bench swaps
- `/atletas/pontuados/<round>`: every player who scored in that round (about 280, coaches included) with
  `pontuacao`, `scout`, `entrou_em_campo`. Saved for all 38 rounds.
- Swaps: the lineup above is the lineup **after** swaps; there is no field that says "swapped". In the saved
  example the luxury reserve Canobbio (`reserva_luxo_id 102928`, 14.2) is in `atletas`, and the starter he replaced,
  Memphis Depay (−0.1), is in `reservas`. The team's `pontos` matched the sum of `atletas` (captain × 1.5) in all
  11 teams checked. So a swap can be inferred (luxury reserve in `atletas`; or a reserve-list player who did not
  play while a same-position player in `atletas` did), but it is not marked. In the 11 teams checked there was no
  ordinary bench swap (a starter who did not play, replaced), so that case was not seen directly.
- Found by CT-19 (2026-12-09): in the saved round 5 team, the coach Luis Zubeldía has 9.15 on the team page but 9.9
  in `/atletas/pontuados/5` (RULES.md's coach formula also gives 9.9). The 11 players match exactly. The results
  page uses the round scores, so for that team it shows 108.10 where Cartola's team page says 107.35. Why the team
  page differs was not found; recheck with a 2027 team.

### 8. Status in the last hour
Off-season: nothing moves. Recheck in round 1 of 2027 by saving `/atletas/mercado` twice in the last hour before
the close.

### 9. Limits
No rate-limit headers and no refusals in about 100 calls. Responses carry `Cache-Control: max-age=60` and come from
a cache (`X-Cache-Status: HIT`), so asking more often than once a minute gives nothing new. Our server still copies
on a slow timer (CLAUDE.md, "Cartola's data").

### Also found
- `/esquemas`: the seven formations with players per position (3-4-3, 3-5-2, 4-3-3, 4-4-2, 4-5-1, 5-3-2, 5-4-1).
  `/mercado/status` names Cartola's default one: `esquema_default_id` 4 (4-4-2) in 2026; the copy keeps it as `defaultFormation` (CT-6).
- `/clubes`: clubs with crests (`escudos` 60/45/30 px).
- Not found (404): `/mercado/destaques`, `/mercado/selecao`, `/rodada/<n>/partidas`.

## What is saved in `fixtures/2026/`

- `mercado_status.json`, `atletas_mercado.json` (prices after round 38), `clubes.json`, `rodadas.json`, `esquemas.json`
- `partidas/1.json` … `partidas/38.json`: every round's games and results
- `pontuados/1.json` … `pontuados/38.json`: every round's player scores
- `time/exemplo_rodada5.json`: one team's round 5 lineup, names removed

Not saved, because Cartola does not keep them: each round's prices for all players (only today's), most selected
players, status changes during a round.

## The owner's other repos

Read on GitHub on 2026-12-09, read only (nothing changed there). GitHub's code search hit its limit, so this
comes from reading each repo's files; a repo not named here was not checked.

### footykit's matches (CT-14, CT-16, CT-17)
- Source: ESPN's unofficial public JSON, no key (`footykit/src/data/espn.ts`: `site.api.espn.com/apis/site/v2/sports/soccer`
  for scoreboards and teams, `site.api.espn.com/apis/v2/sports/soccer` for tables). No published call limit.
- Competitions it is set up for (`config/competitions.ts`): Brasileirão (`bra.1`), Copa do Brasil, Copa do Nordeste,
  Supercopa, Libertadores, Sul-Americana, Recopa, and the Carioca, Paulista, Mineiro and Gaúcho state leagues.
  Its own data check (`docs/phase1-data-check.md`, 2026-11-14): every Série A club passes for league, cups,
  continental and state games; the Brasileirão table is there (20 clubs); 2686 of 2688 games have a stadium and city.
  Other state leagues were not checked.
- How it copies: a GitHub Actions timer (`.github/workflows/snapshot.yml`, every 3 hours) writes one snapshot file to
  Vercel Blob, served on the site; plus a `api/day.ts` function cached by the CDN.
- **Can cartolakit use it? Yes**, same way (our own timed copy from ESPN), or by reading footykit's snapshot.
  Note from footykit: ESPN refuses headless browsers, so tests must use saved files.

### boardkit's drag and drop (CT-6)
- Built on `@dnd-kit/core` 6, `@dnd-kit/sortable` 10, `@dnd-kit/utilities` (`boardkit/package.json`);
  the drag code is `src/features/board/DragContext.tsx`.
- **Not copyable as a file**: it is tied to boardkit's store and card types. **Use the same library and the same
  pattern** in a fresh build (cross-list moves in `onDragOver`, one drag = one undo step, `src/domain/cardDrag.ts`).

### The Slate's PRE / LIVE / POST notes (CT-9)
- Code: calendarkit `src/slate/notes.ts`, `src/slate/NoteBox.tsx`, `src/components/SlateView.tsx`;
  footykit has a copy (`src/slate/notes.ts`, `src/slate/NoteBox.tsx`, `src/components/Slate.tsx`).
- Behaviour: one note per card with `pre`, `live`, `post` and the slot on show (`shown`, starts on `pre`).
  The code says nothing switches the slot but the person ("never the clock or the game's state"): a button cycles
  pre → live → post. Typing saves after 400 ms and at once when leaving the box or the page. Saved in the browser
  (`ck:notes:v1`); other tabs follow. The box grows to 5 lines, then scrolls. Toolbar: switch every card to one
  slot; show / hide all notes (hiding is not saved).
- **Difference with CT-9:** CT-9 asks the slot to follow the round by itself (Pre / Live / Post by market phase).
  The Slate never does that. CT-9's spec wins for that one point; the rest matches the Slate.

### Stack, storage, sign-in (CT-3, CT-22)
- footykit and calendarkit: React 19, Vite, TypeScript, Vitest, Playwright, ESLint, on Vercel.
- Saved data: the browser (localStorage) in footykit, calendarkit and boardkit; footykit also writes its data
  copy to Vercel Blob. bettracker uses a Turso database with one shared password.
- **No sign-in service** in any of them (CT-22's question stays open for the owner).
- Timed copies: all are GitHub Actions timers (footykit every 3 h to Blob; calendarkit daily, committing a JSON
  file that redeploys). None uses Vercel cron.

## ESPN's club games (CT-17)

Checked on 2026-12-09, no key. Saved, cut down to the fields we read, under `fixtures/2026/espn/` (41 requests).
- `/bra.1/teams`: the 20 clubs with ESPN's id and 3-letter code. 18 codes match Cartola's; Bragantino (Cartola RBB,
  ESPN BRA) and Remo (REM, REMO) do not. The fixed list is in `src/data/club-games.ts` (`ESPN_TEAM`); a club not in
  it is matched by its code.
- `/all/teams/<id>/schedule?season=<year>`: one club's games of that year in every competition, with scores.
  **Ask the year by name**: the plain address jumps to next year as soon as the club has a game set for it (on
  2026-12-09 it answered 0 games for Flamengo, whose 2027 Carioca games are already set).
- `/all/teams/<id>/schedule?fixture=true`: the games to come (Flamengo: 6 games from 2027-01-13).
- Our timer asks these every 6 hours (2 per club, 3 in early January when the year has fewer than 5 games), not on
  every 3-hour run. Postponed and cancelled games are left out (ESPN lists the new date as a new game).

## The Odds API (CT-28)

Read on 2026-12-09 on the-odds-api.com (v4 guide, home page, terms of 31 August 2026). No key yet, so no real answer
was saved.
- Owner's answer (2026-12-09): use the free plan. Its terms list as allowed "Displaying our data in a UI, website, or
  mobile app, including for commercial use" and storing it indefinitely; not allowed: reselling it as a data feed.
  Attribution is not required.
- Free plan: 500 credits a month. The pages do not say what happens when they run out.
- Cost: `/v4/sports/{sport}/odds` costs markets × regions credits; we ask `markets=h2h` and one region = **1 credit**.
  A call that returns no games costs nothing. `/v4/sports` and `/v4/sports/{sport}/events` cost nothing.
- Brazil's Série A is `soccer_brazil_campeonato`. Which regions list it is not said: we ask `eu`. If the timer's log
  says "0 games" while the market is open, try `uk` (`ODDS_REGION` in `src/data/odds.ts`; still 1 credit).
- The key goes in the `x-api-key` header, never in the address. Each answer says the credits left
  (`x-requests-remaining`) and the call's cost (`x-requests-last`); the timer logs both and stops asking below 50 left.
- Our timer asks on its 9:17 and 21:17 UTC runs only, never twice within 6 hours: at most 2 calls a day, 62 credits in
  a 31-day month.
- Matching: the answer names clubs in its own words ("Atletico Mineiro"), not Cartola's ids. A game is matched by
  kickoff (within 3 hours) and by both club names against Cartola's slug, short name and nickname. A game with no clear
  match gets no odds ("sem cotação ainda"), and the timer logs its names.
- `fixtures/2026/odds/odds.json` is **made by hand** in the guide's shape for round 38 (club names, prices and
  bookmakers are not real), because there was no key. Replace it with a real saved answer once the key exists.
