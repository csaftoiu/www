# OSAI Defense community website

The public website for the OSAI Defense community at https://osai-defense.zapto.org. Astro builds static pages. A small Node service serves those pages and handles community sign-in.

## Run it locally

```sh
npm install
npm run data:officials   # lawmakers and ZIP lookup data (needed for the representative finder)
npm run dev              # http://localhost:4321
```

The other data steps are optional locally. Every page that uses them shows a notice when its data is missing.

| Command | What it builds | Source | Key |
| --- | --- | --- | --- |
| `npm run data:officials` | Senators, House members, ZIP → district shards | Senate.gov, House Clerk, house.gov, Census Bureau | none |
| `npm run data:federal` | Every AI bill in Congress | GovInfo search + BILLSTATUS | `GOVINFO_API_KEY` (api.data.gov) |
| `npm run data:states` | AI bills in all 50 legislatures | Open States API v3 | `OPENSTATES_API_KEY` |
| `npm run data:lobbying` | Federal lobbying reports that mention AI | LDA.gov | `LDA_API_KEY` (optional) |
| `npm run data:fec` | AI-related political committees | OpenFEC | `FEC_API_KEY` (api.data.gov) |
| `npm run data:forum` | Hottest threads on the community forum | The forum’s public GraphQL API | `PUBLIC_FORUM_URL` |

Generated data is written to `public/data/` and is not committed.

## Community accounts

Public pages are available without signing in. Mattermost manages account
creation, sign-in, and profile changes. On osaid.io, the navbar uses the shared
sign-in cookie for its initial display and confirms the session directly with
Mattermost. The legacy Node server alone uses a host-only website session tied
to the Mattermost user ID and refreshes the display name from Mattermost.

Website content changes go through Git. The original OSAIDefense.org publishing service belongs to the upstream website.

## Community forum and wiki

The forum and wiki are one ForumMagnum site, where a wiki page and a tag are the same thing. While the forum is behind a login, the front page shows an "opening soon" section instead, and switches over by itself on the first rebuild after it opens. With `PUBLIC_FORUM_URL` set, the site shows its hottest threads and core wiki pages, and links:

- a **glossary term** to the wiki page with the same slug (`open-weight`, `preemption`)
- a **bill page** to the wiki page named for the bill: `ca-sb-53` for a state bill, `s-2938` or `hr-10152` for a federal one

## How content works

- **Reviewed tracker:** `src/content/legislation/*.json`. Each record must cite at least one official source and carries a `verifiedAt` date. Analysis and recommended actions appear only once `review.status` is `approved`.
- **All-in-one feed:** built automatically from official records. Facts only, labeled unreviewed.
- **Research:** `src/content/research/*.md`. Author, date, citations and claim labels are required.
- **Campaigns:** `src/content/campaigns/*.md`. Phone script, email text, talking points and related bills.
- **FEC committees listed for review:** `data/fec-committees.json`.

While `prelaunch` is `true` in `src/site.config.ts`, drafts render with a "Draft" badge and a preview banner shows on every page.

### Editorial rules

- Never invent legislation, statuses, sponsors, positions or contact details. Every fact links to the official record.
- Label claims: fact, research, argument, prediction, hypothetical or position.
- Illustrative stories are always marked as composite, not real people.
- No policy conclusion is published without human review.

## Deploy

Use a clean checkout of `csaftoiu/www` at `origin/main` and Node 24 or later. Build the public pages before starting the service.

```sh
export PUBLIC_FORUM_URL=https://osai-defenders.zapto.org
npm ci
npm run data:officials
npm run data:forum
npm run build
```

Check that the forum build reports the Zapto host and its current discussion and wiki counts. The other feeds are optional and use the keys listed above. Public forms require a forms service and Turnstile widget configured for this host.

The user service in `deploy/osai-www.service` serves the release at `~/osai-www/current` on loopback port 8873. Install it under `~/.config/systemd/user/`. The edge config is in `deploy/nginx-www.conf`. It suppresses access and error logs for this vhost to keep authorization codes out of logs.

Keep `~/osai-sso/www.env` mode 0600. Set `OSAI_SSO_CLIENT_ID` and `OSAI_SSO_CLIENT_SECRET` from the trusted Mattermost OAuth client. Its callback is `https://osai-defense.zapto.org/auth/osai/callback`. Set `OSAI_CHAT_BACKEND_URL=http://127.0.0.1:8872` for direct access to the Chat server and `OSAI_ADMIN_MM_ID` to the verified administrator's immutable Chat user ID. The separate `OSAI_WWW_URL`, `OSAI_FORUM_URL`, and `OSAI_CHAT_URL` origins allow isolated HTTPS bench deployments.

When Rocket.Chat is ready, set `PUBLIC_ROCKET_URL=https://osai-defense-rocket.zapto.org` during the build to show both chat links. Set `OSAI_ROCKET_URL` to the same origin at runtime to permit OAuth returns to it. Until then, leave both unset.

### osaid.io release

Build the new hostname in a separate release directory. Supply these public
settings when running the build:

    PUBLIC_SITE_URL=https://osaid.io
    PUBLIC_AUTH_URL=https://auth.osaid.io
    PUBLIC_FORUM_URL=https://forum.osaid.io
    PUBLIC_CHAT_URL=https://mm.osaid.io
    PUBLIC_ROCKET_URL=https://chat.osaid.io

The canonical URLs and sitemap use `PUBLIC_SITE_URL`. The account controls
link to `PUBLIC_AUTH_URL` and preserve the current path, query and fragment.
The Mattermost navigation link uses `PUBLIC_CHAT_URL`.

### Direct Cloudflare Workers release

Run `sh scripts/build-worker.sh` in a clean release checkout. The build emits
the osaid.io canonical URLs, sitemap, share images and llms.txt. The Worker
serves `dist/` through Static Assets. Account state comes from the shared
Mattermost session endpoint with credentials and requires the provider to allow
`https://osaid.io`. The provider's shared sign-in cookie gives the navbar its
initial state before that endpoint confirms the session.

Coordinate the Website, ForumMagnum, and Mattermost transition. Rocket.Chat
stays guest-only for this release. Before cutover, privately verify the shared
provider, its credentialed session endpoint, and all four sites. During the
Mattermost pause, check guest access on the Website and ForumMagnum and verify
the unchanged Rocket.Chat reader. After resuming Mattermost, check Mattermost,
navigation on all four sites, and shared session status.

Old `/auth/osai/login` and `/auth/osai/logout` URLs redirect to the shared
provider via the Worker. The old callback returns 410. The old session URL
always returns a signed-out response and expires the obsolete website cookie
so open pages clear their old account controls on refresh. The Worker needs
the public `OSAI_AUTH_URL` variable. The legacy Node server uses its own OAuth
client and settings.

Keep the existing `osaid.io/*` Route attached to this Worker. Verify that
the apex DNS record is proxied and record the Route ID before rollout.
Roll back by reallocating traffic to a Worker version compatible with the
active Mattermost provider and verify the site on the existing Route. If the
rollback also requires a provider change, pause sign-in and coordinate the
compatible versions before resuming it.

Optional forms still need their own service and Turnstile configured for this
hostname.

For a local-only run, use `wrangler dev --local --infer-origin-from-routes false`
with a private fixture env file outside the checkout. The local flags do not
publish the Worker or activate its Route.
