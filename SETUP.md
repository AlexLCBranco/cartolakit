# Setup — what only the owner can do

Each step is done once. Claude cannot do these: they need your logins.

## Cloudflare: put the site online (CT-3)

Cloudflare's free plan, read on 2026-12-09 on Cloudflare's own pages: it allows a site that earns money (no clause
against it in the Self-Serve Subscription Agreement), plain files are "free and unlimited", and timers exist
(5 per account). One limit for later: a site on a free plan may not take card payments itself.

1. Go to https://dash.cloudflare.com/sign-up and create a free account (Google sign-in is fine).
2. On the dashboard's home page, copy your **Account ID** (right side, "Account ID", click to copy).
3. Go to https://dash.cloudflare.com/profile/api-tokens → **Create Token** → template **Edit Cloudflare Workers** →
   **Use template**. Under "Account Resources" pick your account; under "Zone Resources" pick **All zones**.
   **Continue to summary** → **Create Token**. Copy the token (it is shown only once).
4. Go to https://github.com/AlexLCBranco/cartolakit/settings/secrets/actions → **New repository secret**, twice:
   - Name `CLOUDFLARE_ACCOUNT_ID`, value: the Account ID from step 2.
   - Name `CLOUDFLARE_API_TOKEN`, value: the token from step 3.
5. Go to https://github.com/AlexLCBranco/cartolakit/actions/workflows/deploy.yml → **Run workflow** → **Run workflow**.
   When it is green, open the run, step "Publish to Cloudflare": the last lines show the site's address,
   like `https://cartolakit.<your-name>.workers.dev`.
6. Tell Claude that address. Claude saves it as the `SITE_URL` variable (so the timer can keep the last copy when
   Cartola is down) and as the repo's homepage.

From then on, every push to `main` and every 3 hours the site is published again with a fresh copy of Cartola's data.

A domain of your own (the public name is not chosen yet, PROJECT.md) is added later in Cloudflare: Workers →
cartolakit → Settings → Domains & Routes.

## Supabase and Google: sign-in and saved boards (CT-22)

Supabase's free plan keeps the accounts and the saved boards (PROJECT.md, "Hosting"). Sign-in is with Google only,
so we never keep a password. These steps were written from Claude's knowledge of the two sites on 2026-12-09, not
checked click by click: if a button has a slightly different name, pick the closest one, and tell Claude so this
page gets fixed.

**A. Create the Supabase project**

1. Go to https://supabase.com/dashboard and sign in (Google sign-in or GitHub is fine).
2. **New project**. Name: `cartolakit`. Database password: click **Generate a password** (you will not need it
   here, but keep it in your password manager). Region: **South America (São Paulo)**. Plan: **Free**.
   **Create new project**, then wait about two minutes until it is ready.
3. Open **Project Settings** (the gear, bottom left) → **Data API** (or **API**). Copy the **Project URL**
   (like `https://abcdefgh.supabase.co`). Keep this tab open: step C needs the part `abcdefgh`.
4. In **Project Settings** → **API Keys**, copy the **publishable** key (it starts `sb_publishable_`; on older
   pages it is the **anon public** key). This key is meant to be public: it is safe in the site's files.
   Never copy the **secret** (or **service_role**) key anywhere.

**B. Create the Google sign-in key**

1. Go to https://console.cloud.google.com and sign in with your Google account.
2. At the top, the project picker → **New project**. Name: `cartolakit` → **Create**. Make sure it is selected.
3. Menu ☰ → **APIs & Services** → **OAuth consent screen** (on newer pages: **Google Auth Platform**) →
   **Get started**. App name: the site's name (`cartolakit` until the public name is chosen). Support email: yours.
   Audience: **External**. Contact email: yours. Agree → **Create**.
4. Menu ☰ → **APIs & Services** → **Credentials** → **Create credentials** → **OAuth client ID**.
   Application type: **Web application**. Name: `cartolakit`.
   Under **Authorized redirect URIs** → **Add URI**: `https://abcdefgh.supabase.co/auth/v1/callback`
   (your own `abcdefgh` from A3). **Create**.
5. Copy the **Client ID** and the **Client secret** shown.
6. Back in **OAuth consent screen** (or **Audience**), click **Publish app** so anyone can sign in, not only you.

**C. Turn Google on in Supabase**

1. In the Supabase project: **Authentication** → **Sign In / Providers** (or **Providers**) → **Google** →
   turn it on. Paste the Client ID and Client secret from B5 → **Save**.
2. **Authentication** → **URL Configuration**. Site URL: the site's address from the Cloudflare steps above
   (like `https://cartolakit.<your-name>.workers.dev`). Under **Redirect URLs** add the same address, and also
   `http://localhost:4191` (for the tests on Claude's side). **Save**.

**D. Give the two public keys to the site**

1. Go to https://github.com/AlexLCBranco/cartolakit/settings/variables/actions → **New repository variable**, twice
   (variables, not secrets: both values are public by design):
   - Name `SUPABASE_URL`, value: the Project URL from A3.
   - Name `SUPABASE_PUBLISHABLE_KEY`, value: the key from A4.
2. Tell Claude it is done. Claude then builds CT-22: sign-in, moving your boards to the account, and the small
   timed ping that stops Supabase from pausing the project after a week with no visits.

## The Odds API: the odds tab (CT-28)

The odds come from The Odds API's free plan (500 credits a month). Our timer uses at most 62 a month (DATA.md,
"The Odds API"). Without the key the site works the same, with "Ainda não temos as cotações desta rodada" in the tab.

1. Go to https://the-odds-api.com → **Get API Key** → the free plan (**Starter**). Give your email; the key comes by email.
2. Go to https://github.com/AlexLCBranco/cartolakit/settings/secrets/actions → **New repository secret**:
   name `ODDS_API_KEY`, value: the key. (A secret, not a variable: anyone with the key could spend your credits.)
3. Nothing else. The next timer run at 06:17 or 18:17 Brasília time asks for the odds. Pushes and manual runs never
   ask, so they never spend credits. (The timer only publishes once Cloudflare is set up, above.)
