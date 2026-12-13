import { bindings, defineConfig } from "cf/config";
import * as entrypoint from "./src/index.ts" with { type: "cf-worker" };

export default defineConfig({
	accountId: "158870989b06ec5d32a2b306d1b6379a",
	worker: {
		name: "osaidefense-forms",
		compatibilityDate: "2026-12-08",
		entrypoint,
		domains: ["forms.osaidefense.org"],
		observability: { enabled: true },
		env: {
			DB: bindings.d1({ id: "e25aa700-fa55-4f51-8a6f-3a770bce5fea", name: "osaidefense-forms" }),
			// Five submissions per visitor per minute. Counted in memory at the edge; nothing is stored.
			RATE_LIMITER: bindings.rateLimit({ namespace: "1001", simple: { limit: 5, period: 60 } }),
			// Sites allowed to submit. Local addresses are for testing the site with `npm run dev`.
			ALLOWED_ORIGINS: bindings.json([
				"https://osaidefense.org",
				"https://www.osaidefense.org",
				"http://localhost:4321",
				"http://127.0.0.1:4321",
			]),
			// Cloudflare Turnstile secret. Kept out of the repo; uploaded with `npm run deploy`.
			TURNSTILE_SECRET: bindings.secret(),
			// Shared with the forum's server so only it can add forum members who asked for updates.
			FORUM_KEY: bindings.secret(),
			// Tells the team when someone writes in. It can only send from this one address.
			EMAIL: bindings.sendEmail({ allowedSenderAddresses: ["forms@osaidefense.org"] }),
			// Where those alerts go. Kept out of the repo because it's someone's own inbox.
			ALERT_TO: bindings.secret(),
		},
	},
});
