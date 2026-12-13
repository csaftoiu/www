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

Public pages are available without signing in. Chat manages account creation, sign-in, and profile changes. The website stores a host-only session tied to the immutable Chat user ID. Signed-in page loads refresh the name from Chat.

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

Run the new release on its own loopback port with `OSAI_WWW_URL=https://osaid.io`,
`OSAI_FORUM_URL=https://forum.osaid.io`, `OSAI_CHAT_URL=https://mm.osaid.io`,
`OSAI_CHAT_BACKEND_URL=https://mm.osaid.io` and
`OSAI_ROCKET_URL=https://chat.osaid.io`. Provision its own trusted Mattermost
OAuth application with the exact callback `https://osaid.io/auth/osai/callback`
whose credential derives a separate session encryption key. The legacy release retains its own
build, runtime configuration, callback and session key.

### Direct Cloudflare Workers release

Run `sh scripts/build-worker.sh` in a clean release checkout. The build emits
the osaid.io canonical URLs, sitemap, share images and llms.txt. The Worker
serves `dist/` through Static Assets and handles only the existing
`/auth/osai/*` server routes. The signed-in profile refresh goes directly to
the Mattermost provider at mm.osaid.io. It needs no separate website server.

The Worker config maps the `osaid.io/*` Route to this Worker. Before release,
verify that the apex DNS record is proxied in the `osaid.io` Cloudflare zone.
The Route keeps the existing DNS record and origin in place. Record the Route
ID at cutover. To roll back, remove that exact Route and verify that the
previous origin answers at `https://osaid.io`. Keep the Route out of subsequent
deployments while the rollback is in effect.

Use the trusted client registered for `https://osaid.io/auth/osai/callback`. Set
`OSAI_SSO_CLIENT_ID`, `OSAI_SSO_CLIENT_SECRET` and `OSAI_ADMIN_MM_ID` through
the Worker secret bindings. Keep the existing Zapto release and its OAuth
configuration separate. Optional forms still need their own service and
Turnstile configured for this hostname.

For a local-only run, use `wrangler dev --local --infer-origin-from-routes false`
with a private fixture env file outside the checkout. The local flags do not
publish the Worker or activate its Route.
