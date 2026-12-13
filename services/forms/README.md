# OSAI Defense forms service

A Cloudflare Worker at `https://forms.osaidefense.org` that receives the site's forms (policy updates sign-up, coalition, story, contact) and stores them in a Cloudflare D1 database.

- **Spam protection:** a hidden honeypot field, Cloudflare Turnstile, and a limit of five submissions per visitor per minute.
- **Privacy:** no IP addresses or browser details are stored. Each submission keeps the page, form, time and country.
- **Mailing list:** every sign-up goes into `supporters`, one row per email. Every form submission is also kept in `submissions`.

## Forum sign-ups

The forum's server can add people who tick the updates box when they create an account, once they've confirmed their email: `POST /forum-signup` with `{ "email": "..." }` and `Authorization: Bearer <FORUM_KEY>`. They go on the same mailing list, marked with the source `forum`.

## Alerts

When someone sends a contact, story, coalition or partner form, the service emails it to the team address in `ALERT_TO`. Replying answers that person directly. Sign-ups don't send an alert. The message is saved first, so a failed alert never loses it.

## Commands

Run these in this folder after `npm install`. They use your `cf` sign-in.

| Command | What it does |
| --- | --- |
| `npm test` | Runs the tests in the Workers runtime against a local database |
| `npm run dev` | Runs the Worker locally |
| `npm run deploy` | Deploys to Cloudflare, uploading the Turnstile secret from `~/osaidefense/.secrets/forms.env` |
| `npm run export` | Downloads the mailing list as CSV to `exports/` (not committed) |
| `npm run export -- submissions` | Downloads every submission; or name one form: `signup`, `coalition`, `story`, `contact` |

Schema changes go in `migrations/` and are applied with `npx cf d1 migrations apply <database id>`.

## Secrets

`TURNSTILE_SECRET` and `FORUM_KEY` are never committed. They live in `~/osaidefense/.secrets/forms.env` on the maintainer's machine. The Turnstile one can be reissued from the Turnstile widget "OSAI Defense forms" in the Cloudflare dashboard. `FORUM_KEY` is any long random value; the forum's hosting needs the same one, as `OSAI_FORMS_KEY`.
