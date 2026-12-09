# cartolakit — what this project is

Written from Claude chat on 2026-12-09. Nothing is built yet. The plan is `FEATURE_BACKLOG.md`.
This project was idea U-1 ("Cartola helper website", 2026-11-20) in backlogkit's unassigned ideas; it left that list on 2026-12-09 when this repo was made.

## What it is

A public website, in Brazilian Portuguese, where people plan their Cartola FC team: they rank players in lists
per position ("power rankings"), keep notes on why, build the team on a pitch, and after the round see how their
thinking did. It is a rebuild, for the public, of a spreadsheet the owner used for himself. Features come from
that spreadsheet; the design does not ("i dont want u to copy the design just the features").

It is not a replacement for Cartola's site or app. The team is still sent in Cartola (sending from here is I-1).

## Who it is for

1. Creators who make Cartola videos. Today the big channels and Cartola's own channel record Cartola's own
   screen (the owner watched them). A ranking board that looks good on video, with a link under the video, is the
   way this site gets users for free.
2. Their viewers, who open the link (mostly on a phone), copy the board and pick a team.
3. Any player who wants to plan with more care, like the owner did.

## Dates

- The 2027 Brasileirão starts on 2027-01-27 (CBF calendar, announced October 2026). The fixture list was not out
  on 2026-12-09; the 2026 one came out on 2025-12-15.
- Cartola's 2027 rules were not announced on 2026-12-09. Rule changes usually come when the market opens.

## What it must not become

- No stats or AI features to match the other apps. Checked on 2026-12-09 (their own pages, not the apps):
  - Chapeleiro (phone app, free with a Pro plan): guided lineup sent to Cartola, minimum to valorize, live partials, AI predictions. https://www.chapeleiroia.com.br/
  - Cartomante FC (phone app, subscription): AI team generation, automatic lineup, compare 5 players, xG. https://aplicativo.cartomantefc.com.br/
  - Capitão Cartoleiro (website, R$ 19,90 a month or R$ 149,90 a year): lineup builder, sortable player table, compare 4 players, matchup analysis. https://www.capitaocartoleiro.com.br/
  - CartolaMan (phone app): live tracking with Globo login, AI lineup suggestions. https://www.cartolaman.com/
  - Guru do Cartola (app and site): lineup on the website through a code from their app. https://gurudocartola.com/
  - Cartola FC Mix (content site): tips, partials, most selected. https://cartolafcmix.com/
- None of those pages mentions rankings made by the user or a link to share one, and almost all are phone apps.
  That is the open space: a desktop ranking board for creators, shared by link.
- Basic numbers are shown on every card (price, average, games, last score, opponent, status). Anything that
  needs data Cartola does not give (xG, heatmaps, models) is out.

## Rules for the build

- Portuguese on screen, always. English in code and in these files.
- Desktop first and detailed. The phone does one job (CT-25).
- One screen while planning: rankings, team, games and notes in view together; table and odds in a side panel.
- Cartola's rules come from `RULES.md` and a settings file (CT-2), never from memory or from code.
- Cartola's data is copied by our server on a timer; visitors never make us call Cartola (CLAUDE.md).
- The site says it is unofficial. "Cartola", club crests and player photos belong to Globo and the clubs; the data
  is unofficial and Globo can cut it off. The other apps live with the same risk. This was not checked by a lawyer.

## Costs (the owner wants it free to build)

- Free: Cartola's data (if reachable), a small database on a free plan, the build itself.
- Not free: traffic. All the owner's apps share one free Vercel plan and its request limit, and that plan does
  not allow commercial use (ads or a paid plan would need the paid one). A public site also needs a domain.
- Odds are the one input that is not free by default (CT-28).

## Hosting (decided 2026-12-09)

Cloudflare's free plan for the site, Supabase's free plan for accounts and saved boards. Not Vercel.
- Why not Vercel: its free plan forbids commercial use and the paid one is $20 a month per seat, which the owner
  finds too expensive for a Brazil-only site. It also takes this site off the request budget shared by his other apps.
- Why Cloudflare: plain files are free and unlimited, server code gets 100,000 requests a day free, and the first
  paid step is about $5 a month. That it allows a money-making site on the free plan comes from a third-party
  comparison; CT-3 read Cloudflare's own terms on 2026-12-09 and found no clause against it (Self-Serve
  Subscription Agreement), but a site on a free plan may not take card payments itself (section 2.2.1(h)).
- Why not Netlify: commercial use is allowed, but the free plan has 300 credits a month and suspends the site for
  the rest of the month when they run out, the worst failure for a site that lives on spikes from videos.
- Supabase free: 0.5 GB, 50,000 monthly users, two projects, paused after a week with no activity (CT-22 adds a
  ping). Commercial use on the free plan comes from community answers, not the terms. Paid is $25 a month.
- Expected cost: nothing a month at launch plus a domain; $5 a month for Cloudflare first if it grows.
- Catch: every other app of the owner is on Vercel, so the deploy here is set up fresh.

## Money (owner, 2026-12-09)

The owner expects to make money from this site eventually ("this is meant for the public so i would expect to
eventually make money from this"). How (ads, a paid plan, sponsors) is not decided. What it means for the build:
- Hosting: Vercel's free plan does not allow commercial use, so this site runs on Cloudflare ("Hosting" above).
- Free data plans: a "free" plan for odds or weather often excludes sites that earn money. CT-16 and CT-28 must read
  the terms for a commercial site, not only a public one.
- Sign-in (CT-22) is what a paid plan would hang on later, so accounts are not optional in the long run.
- The ranking board and share links stay free: creators using them is how the site gets users.
- Earning money from Cartola's unofficial data and name raises the risk already noted above. Other apps charge
  (Capitão Cartoleiro, Cartomante), so it is done, but nobody checked it with a lawyer.

## What Claude chat could not verify (CT-1 and CT-2 answer these)

- Whether Cartola's data is reachable and what exactly it holds (blocked from chat).
- Every rule in CT-2 comes from unofficial pages.
- Open-Meteo's free terms for a public site. (The Odds API's were read for CT-28: DATA.md.)
- What footykit, boardkit and the Slate already have that can be reused.

## Open decisions (the owner's)

- The public name. `cartolakit` is only the repo's name. Claude proposed "Prancheta" (unchecked: may be taken);
  the owner had no idea yet. Keeping "Cartola" out of the public name is the cautious choice.
- The domain and when to move to a paid hosting plan.
- The owner will make this repo private once the app is public ("once the app is public we make the thing
  private"); check then that backlogkit can still read it.
- The odds source (CT-28): decided 2026-12-09, The Odds API's free plan (DATA.md, "The Odds API").
