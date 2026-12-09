# Reports — cartolakit

Newest first. One report per backlog run (CLAUDE.md, "Feature backlog, built list and ideas").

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
