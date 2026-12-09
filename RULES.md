# Cartola's rules (CT-2)

Every rule the app must obey, one line each, with its source. Read on 2026-12-09. **The owner read it on 2026-12-09**:
"close enough", and he confirmed the reserve price rule (below). Everything still marked "not found" stays unknown
until the 2027 rules come out. The app reads the team-building rules from `rules/cartola-rules.json`, never
from code; the 2027 rules are a change to that file.

## Where these come from

Cartola's help site front page (`https://ajuda.globo/cartola/`) answered 404, and ge.globo.com refused automated
reading, so no 2026 rules page was read. Sources, best first:

- **D: Cartola's own 2026 data** (`api.cartola.globo.com`, saved in `fixtures/2026/`, see `DATA.md`). What the game
  actually did in 2026.
- **T: official Terms of Use**, https://ajuda.globo/cartola/termos-e-politicas/faq/termo-de-uso.ghtml, dated
  2024-03-14 and written for **season 2024**. Official, but two seasons old.
- **M: official help**, https://ajuda.globo/cartola/app/jogo/faq/que-horas-o-mercado-do-cartola-fecha.ghtml (updated 2023-03-16).
- **P: official help**, https://ajuda.globo/cartola/app/assinatura/faq/quais-os-beneficios-do-cartola-pro.ghtml (2024-03-14).
- Anything else is marked **unofficial**.

## The team

- 11 players (one of them the captain) and 1 coach. — T, item 5; D: every saved lineup has 12 `atletas`.
- Budget at the start of 2026: 100 cartoletas. — D: `cartoleta_inicial: 100` in `/mercado/status`. (T says 100 for 2024; unofficial: folhape.com.br, 2025-03-11, says 110 in 2025.)
- Seven formations: 3-4-3, 3-5-2, 4-3-3, 4-4-2, 4-5-1, 5-3-2, 5-4-1, with players per position as in `rules/cartola-rules.json`. — D: `/esquemas`; T, item 5.6.

## The captain

- The captain's score counts 1.5 times. — T ("multiplicada por 1,5"); D: in 11 saved lineups the team's points equal the sum with the captain × 1.5.
- The captain is one of the 11 players, so the coach cannot be captain. — T (wording only; no line says it outright).

## The bench

- Optional, up to 5 reserves, one for each position of the formation; no reserve coach. — T, item 5.10. ("Up to" is in T; "optional" is not said outright.)
- A reserve comes in only when the starter of his position did not play, for any reason. — T, item 5.10.
- He comes in only if he scored above zero. — T, item 5.10. (So a reserve who did not play does not come in: he has no positive score.)
- After the swap, Cartola's lineup shows the reserve among the starters and the replaced starter on the bench; nothing marks it as a swap. — D (`DATA.md`, question 7).
- A reserve cannot cost more than any starter of his position, so not more than the cheapest one; the same price is allowed. — **Owner**, 2026-12-09 ("a reserve can't cost more than any starter of the same position"). No official page was read for it. The luxury reserve is a bench player, so the app applies it to him too.
- When the swap happens and what it does to the budget: **not found**.

## The luxury reserve

- One bench player can be the luxury reserve. — D: `reserva_luxo_id` on every 2026 lineup. **Unofficial** for the rule itself: goal.com, 2025-03-13 (https://www.goal.com/br/listas/o-que-como-funciona-reserva-de-luxo-novo-recurso-cartola/blt4313cac2920ac4f0).
- He replaces the lowest-scoring starter of his own position, only if he scored more. — **Unofficial** (goal.com, above; oficinadanet.com.br, 2026-01-28). D shows one case that fits: luxury reserve Canobbio (14.2) in, starting forward Memphis Depay (−0.1) out.
- Tie between two starters; whether he gets the captain's 1.5 when he replaces the captain: **not found**.

## The coach

- Coach's score = the points of every player of his club who played or scored in the match (starters and substitutes), added up and divided by 11, plus 1 point if the club won. — T, item 5.4 ("1 (um) ponto extra por cada vitória"); D: this formula gives the exact score of all 712 coaches in 2026's counting games.
- Since when the win bonus exists: **not found**.

## The market

- The market closes 1 minute before the round's first game. — M; D: round 38 closed at 21:29 for a 21:30 kickoff.
- It reopens when the round's scores are done, with no fixed time; delays get a new reopening forecast. — T, items 6.1 and 6.1.1.

## Price changes

- Prices change each round from the last round's performance; the formula is not published ("a Nosso exclusivo critério"). — T.
- Pro subscribers get price-change notices. — P.
- 2026: the change is based on the player's current price and no longer carries over from round 1. — **Unofficial** (oficinadanet.com.br, 2026-02-04).

## Scores per action (2024 table)

From T, item 5.4. Unofficial (oficinadanet.com.br, 2026-01-28): the 2026 table is the same as 2025's. Not in
`rules/cartola-rules.json`: the app takes each player's score from Cartola's data and does not compute it.

G goal +8 · A assist +5 · SG clean sheet (goalkeepers, centre-backs, full-backs) +5 · DS tackle +1.2 · FC foul committed −0.3 ·
CA yellow card −1 · CV red card −3 · GC own goal −3 · DE save (goalkeeper) +1 · DP penalty saved +7 · GS goal conceded (goalkeeper) −1 ·
PS penalty won +1 · FF shot off target +0.8 · FD shot saved +1.2 · FT shot hits the post +3 · I offside −0.1 · PP penalty missed −4 ·
PC penalty conceded −1 · FS foul suffered +0.5.

## Not found

Nothing below may be filled in from memory. The owner may know them, or they can be read in the app or on ge.globo by hand.

1. Any official 2026 rules page (the newest official rules text is the 2024 Terms of Use).
2. ~~The reserve's price rule.~~ Confirmed by the owner on 2026-12-09 (see "The bench").
3. When the bench swap happens, and whether the price difference goes back to the budget.
4. Whether the bench is optional (T says "up to 5"; it does not say "optional").
5. Official luxury reserve rules: whom he replaces, ties (Claude chat had "the captain is replaced", 2025 rule), the captain's multiplier, whether Pro is needed.
6. Since when the coach's win bonus exists.
7. The 2026 price-change rule on an official page.
8. The 2026 scoring table on an official page.
