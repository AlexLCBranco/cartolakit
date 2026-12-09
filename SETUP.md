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
