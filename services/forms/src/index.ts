import { env } from "cloudflare:workers";

/**
 * OSAI Defense forms service.
 *
 * POST /submit/:kind  (signup | coalition | story | contact | partner)
 *
 * Checks the honeypot, a per-visitor rate limit and Cloudflare Turnstile, validates the
 * fields for that form, and stores the submission in D1. Sign-ups also go on the mailing
 * list (supporters), one row per email. No IP address or user agent is ever stored.
 *
 * POST /forum-signup  (called by the forum's server, never a browser)
 *
 * Adds someone who asked for updates when they created a forum account, after they've
 * confirmed their email there. Needs the shared FORUM_KEY.
 */

const KINDS = ["signup", "coalition", "story", "contact", "partner"] as const;
type Kind = (typeof KINDS)[number];

const MAX_BODY = 32 * 1024;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Fields each form may send, with their maximum lengths. Anything else is dropped. */
const FIELDS: Record<Kind, Record<string, number>> = {
	signup: { email: 254, zip: 5, roles: 400, consent: 3 },
	coalition: { organization: 200, orgType: 100, name: 120, role: 120, email: 254, website: 300, message: 5000, consent: 3 },
	partner: { organization: 200, orgType: 100, name: 120, role: 120, email: 254, website: 300, message: 5000, consent: 3 },
	story: { name: 120, email: 254, occupation: 200, state: 60, story: 10000, consent: 3 },
	contact: { name: 120, email: 254, topic: 100, message: 5000 },
};

/** Fields that must be present and non-empty. */
const REQUIRED: Record<Kind, string[]> = {
	signup: ["email", "consent"],
	coalition: ["organization", "orgType", "name", "email", "consent"],
	partner: ["organization", "orgType", "name", "email", "consent"],
	story: ["name", "email", "story", "consent"],
	contact: ["name", "email", "topic", "message"],
};

const LABEL: Record<string, string> = {
	email: "Email address",
	consent: "Consent",
	organization: "Organization name",
	orgType: "Organization type",
	name: "Name",
	story: "Your story",
	topic: "Topic",
	message: "Message",
};

const THANKS: Record<Kind, string> = {
	signup: "You’re on the list. We’ll be in touch when your voice can make a difference.",
	coalition: "We received your inquiry and will get back to you soon.",
	partner: "We received your inquiry and will get back to you soon.",
	story: "Thank you for sharing your story. We will never publish it without your approval of the final text.",
	contact: "We received your message and will reply as soon as we can.",
};

export default {
	async fetch(request, _env, ctx): Promise<Response> {
		const url = new URL(request.url);
		const origin = request.headers.get("origin");
		const cors = corsHeaders(origin);

		if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
		if (request.method === "GET" && url.pathname === "/") return json({ ok: true, service: "osaidefense-forms" }, 200, cors);

		if (url.pathname === "/forum-signup") return forumSignup(request);

		const match = url.pathname.match(/^\/submit\/([a-z]+)\/?$/);
		if (!match) return json({ message: "Not found." }, 404, cors);
		if (request.method !== "POST") return json({ message: "Use POST." }, 405, cors);

		const kind = match[1] as Kind;
		if (!KINDS.includes(kind)) return json({ message: "Unknown form." }, 404, cors);
		if (origin && !allowedOrigin(origin)) return json({ message: "This form only accepts submissions from OSAIDefense.org." }, 403, cors);

		const ip = request.headers.get("cf-connecting-ip") ?? "unknown";
		const { success } = await env.RATE_LIMITER.limit({ key: ip });
		if (!success) return json({ message: "Too many submissions. Please wait a minute and try again." }, 429, cors);

		const raw = await request.text();
		if (raw.length > MAX_BODY) return json({ message: "That submission is too long." }, 413, cors);
		let body: Record<string, unknown>;
		try {
			body = JSON.parse(raw);
			if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error();
		} catch {
			return json({ message: "We could not read that submission." }, 400, cors);
		}

		// Honeypot: real people never fill this in. Pretend it worked so bots learn nothing.
		if (str(body.website_url)) return json({ ok: true, message: THANKS[kind] }, 200, cors);

		if (env.TURNSTILE_SECRET) {
			const ok = await verifyTurnstile(str(body.turnstileToken), ip);
			if (!ok) return json({ message: "We couldn’t verify you’re human. Please refresh the page and try again." }, 400, cors);
		}

		const result = clean(kind, body);
		if ("error" in result) return json({ message: result.error }, 400, cors);
		const f = result.fields;

		const page = str(body.page).slice(0, 300) || null;
		const source = str(body.source).slice(0, 60) || kind;
		const country = (request.cf?.country as string | undefined) ?? null;
		const consent = f.consent === "yes" ? 1 : 0;
		const email = String(f.email).toLowerCase();
		const { email: _e, name, zip, consent: _c, ...rest } = f;

		const insert = env.DB.prepare(
			`INSERT INTO submissions (kind, email, name, zip, consent, fields, page, source, country)
			 VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)`,
		).bind(kind, email, (name as string) ?? null, (zip as string) ?? null, consent, JSON.stringify(rest), page, source, country);

		const statements = [insert];
		if (kind === "signup") {
			statements.push(
				env.DB.prepare(
					`INSERT INTO supporters (email, zip, roles, consent, consented_at, first_source, last_source)
					 VALUES (?1, ?2, ?3, 1, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), ?4, ?4)
					 ON CONFLICT (email) DO UPDATE SET
					   zip = COALESCE(excluded.zip, supporters.zip),
					   roles = excluded.roles,
					   consent = 1,
					   consented_at = excluded.consented_at,
					   unsubscribed_at = NULL,
					   last_source = excluded.last_source,
					   signups = supporters.signups + 1,
					   updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`,
				).bind(email, (zip as string) ?? null, JSON.stringify(rest.roles ?? []), source),
			);
		}

		try {
			await env.DB.batch(statements);
		} catch (err) {
			console.error("store failed", kind, err);
			return json({ message: "Something went wrong on our end. Please try again in a moment." }, 500, cors);
		}
		// The message is already saved, so a failed alert never reaches the visitor.
		if (kind !== "signup") ctx.waitUntil(alertTeam(kind, email, f));
		return json({ ok: true, message: THANKS[kind] }, 200, cors);
	},
} satisfies ExportedHandler;

/** Email the team what someone sent. Replying goes straight to that person. */
async function alertTeam(kind: Kind, email: string, fields: Record<string, string | string[]>) {
	if (!env.ALERT_TO) return;
	const about = String(fields.topic ?? fields.organization ?? fields.name ?? "").replace(/\s+/g, " ").slice(0, 100);
	const lines = Object.entries(fields)
		.filter(([key]) => key !== "consent")
		.map(([key, value]) => `${LABEL[key] ?? key}: ${String(value)}`);
	try {
		await env.EMAIL.send({
			to: env.ALERT_TO,
			from: { email: "forms@osaidefense.org", name: "OSAI Defense website" },
			replyTo: email,
			subject: `New ${kind} message${about ? `: ${about}` : ""}`,
			text: `${lines.join("\n\n")}\n\nReply to this email to answer them. Be careful with links from people you don't know.`,
		});
	} catch (err) {
		console.error("alert failed", kind, err);
	}
}

async function forumSignup(request: Request): Promise<Response> {
	if (request.method !== "POST") return json({ message: "Use POST." }, 405, {});
	const key = request.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
	if (!env.FORUM_KEY || !(await sameSecret(key, env.FORUM_KEY))) return json({ message: "Not authorized." }, 401, {});

	const raw = await request.text();
	if (raw.length > 2048) return json({ message: "That request is too long." }, 413, {});
	let email = "";
	try {
		email = str((JSON.parse(raw) as { email?: unknown } | null)?.email).toLowerCase();
	} catch {
		return json({ message: "We could not read that request." }, 400, {});
	}
	if (email.length > 254 || !EMAIL.test(email)) return json({ message: "Please enter a valid email address." }, 400, {});

	try {
		await env.DB.batch([
			env.DB.prepare("INSERT INTO submissions (kind, email, consent, source) VALUES ('signup', ?1, 1, 'forum')").bind(email),
			// Keeps any ZIP code and roles they already gave us on the website.
			env.DB.prepare(
				`INSERT INTO supporters (email, consent, consented_at, first_source, last_source)
				 VALUES (?1, 1, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'forum', 'forum')
				 ON CONFLICT (email) DO UPDATE SET
				   consent = 1,
				   consented_at = excluded.consented_at,
				   unsubscribed_at = NULL,
				   last_source = 'forum',
				   signups = supporters.signups + 1,
				   updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`,
			).bind(email),
		]);
	} catch (err) {
		console.error("store failed", "forum-signup", err);
		return json({ message: "Could not save that sign-up." }, 500, {});
	}
	return json({ ok: true }, 200, {});
}

/** Compare without revealing, through timing, how much of the key was right. */
async function sameSecret(a: string, b: string) {
	const hash = (s: string) => crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
	const [x, y] = await Promise.all([hash(a), hash(b)]);
	return crypto.subtle.timingSafeEqual(x, y);
}

/** Keep only this form's fields, trim and bound them, and check required ones. */
function clean(kind: Kind, body: Record<string, unknown>): { fields: Record<string, string | string[]> } | { error: string } {
	const allowed = FIELDS[kind];
	const fields: Record<string, string | string[]> = {};
	for (const [key, max] of Object.entries(allowed)) {
		const v = body[key];
		if (key === "roles") {
			const list = (Array.isArray(v) ? v : v == null ? [] : [v]).map(str).filter(Boolean).map((s) => s.slice(0, 60)).slice(0, 10);
			if (list.length) fields.roles = list;
			continue;
		}
		const s = str(v);
		if (s.length > max) return { error: `${LABEL[key] ?? key} is too long.` };
		if (s) fields[key] = s;
	}
	for (const key of REQUIRED[kind]) {
		if (!fields[key]) return { error: `${LABEL[key] ?? key} is required.` };
	}
	if (!EMAIL.test(String(fields.email))) return { error: "Please enter a valid email address." };
	if (fields.zip && !/^\d{5}$/.test(String(fields.zip))) return { error: "ZIP code should be five digits." };
	if (fields.consent && fields.consent !== "yes") return { error: "Consent is required." };
	if (fields.website && !/^https?:\/\//i.test(String(fields.website))) fields.website = `https://${fields.website}`;
	return { fields };
}

async function verifyTurnstile(token: string, ip: string) {
	if (!token) return false;
	const form = new FormData();
	form.append("secret", env.TURNSTILE_SECRET);
	form.append("response", token);
	if (ip !== "unknown") form.append("remoteip", ip);
	try {
		const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body: form });
		const out = (await res.json()) as { success?: boolean; hostname?: string };
		return out.success === true;
	} catch {
		return false;
	}
}

function allowedOrigin(origin: string) {
	return (env.ALLOWED_ORIGINS as readonly string[]).includes(origin);
}

function corsHeaders(origin: string | null): Record<string, string> {
	const h: Record<string, string> = {
		"access-control-allow-methods": "POST, OPTIONS",
		"access-control-allow-headers": "content-type",
		"access-control-max-age": "86400",
		vary: "origin",
	};
	if (origin && allowedOrigin(origin)) h["access-control-allow-origin"] = origin;
	return h;
}

function json(data: unknown, status: number, headers: Record<string, string>) {
	return new Response(JSON.stringify(data), {
		status,
		headers: { ...headers, "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
	});
}

function str(v: unknown): string {
	return typeof v === "string" ? v.trim() : typeof v === "number" ? String(v) : "";
}
