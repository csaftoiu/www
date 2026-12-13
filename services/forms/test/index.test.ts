import { exports, env } from "cloudflare:workers";
import { describe, expect, it, vi } from "vite-plus/test";

const SITE = "https://osaidefense.org";
let n = 0;

/** Each call uses its own visitor address so the per-visitor rate limit doesn't interfere. */
function submit(kind: string, body: unknown, init: { origin?: string | null; ip?: string } = {}) {
	const headers: Record<string, string> = { "content-type": "application/json", "cf-connecting-ip": init.ip ?? `203.0.113.${++n}` };
	if (init.origin !== null) headers.origin = init.origin ?? SITE;
	return exports.default.fetch(`https://forms.osaidefense.org/submit/${kind}`, {
		method: "POST",
		headers,
		body: typeof body === "string" ? body : JSON.stringify(body),
	});
}

const rows = (sql: string, ...args: unknown[]) => env.DB.prepare(sql).bind(...args).all().then((r) => r.results as Record<string, unknown>[]);

describe("forms service", () => {
	it("answers a health check", async () => {
		const res = await exports.default.fetch("https://forms.osaidefense.org/");
		expect(res.status).toBe(200);
		expect(await res.json()).toMatchObject({ ok: true });
	});

	it("stores a sign-up and adds it to the mailing list", async () => {
		const res = await submit("signup", { email: "Ada@Example.org ", zip: "43215", roles: ["Developer", "Small business owner"], consent: "yes", source: "footer", page: "/" });
		expect(res.status).toBe(200);
		expect(res.headers.get("access-control-allow-origin")).toBe(SITE);
		const [sub] = await rows("SELECT * FROM submissions WHERE email = ?", "ada@example.org");
		expect(sub).toMatchObject({ kind: "signup", zip: "43215", consent: 1, source: "footer", page: "/" });
		expect(JSON.parse(String(sub.fields))).toEqual({ roles: ["Developer", "Small business owner"] });
		const [sup] = await rows("SELECT * FROM supporters WHERE email = ?", "ada@example.org");
		expect(sup).toMatchObject({ zip: "43215", signups: 1, first_source: "footer" });
		expect(JSON.parse(String(sup.roles))).toEqual(["Developer", "Small business owner"]);
	});

	it("keeps one mailing-list row per email when someone signs up twice", async () => {
		await submit("signup", { email: "twice@example.org", consent: "yes", source: "footer" });
		await submit("signup", { email: "twice@example.org", zip: "10001", consent: "yes", source: "join" });
		const list = await rows("SELECT * FROM supporters WHERE email = ?", "twice@example.org");
		expect(list).toHaveLength(1);
		expect(list[0]).toMatchObject({ signups: 2, zip: "10001", first_source: "footer", last_source: "join" });
		expect(await rows("SELECT id FROM submissions WHERE email = ?", "twice@example.org")).toHaveLength(2);
	});

	it("stores coalition, story and contact submissions", async () => {
		for (const [kind, body] of [
			["coalition", { organization: "Acme Co", orgType: "Small or local business", name: "Pat", email: "pat@acme.test", website: "acme.test", consent: "yes" }],
			["story", { name: "Sam", email: "sam@example.org", story: "Open models let my shop compete.", consent: "yes" }],
			["contact", { name: "Lee", email: "lee@example.org", topic: "Press and media", message: "Interview request." }],
		] as const) {
			const res = await submit(kind, body);
			expect(res.status, kind).toBe(200);
		}
		const [co] = await rows("SELECT fields FROM submissions WHERE kind = 'coalition'");
		expect(JSON.parse(String(co.fields))).toMatchObject({ organization: "Acme Co", website: "https://acme.test" });
		expect(await rows("SELECT email FROM supporters WHERE email IN ('pat@acme.test','sam@example.org','lee@example.org')")).toHaveLength(0);
	});

	it("rejects missing required fields, bad emails and missing consent", async () => {
		expect((await submit("signup", { email: "not-an-email", consent: "yes" })).status).toBe(400);
		expect((await submit("signup", { email: "ok@example.org" })).status).toBe(400);
		expect((await submit("contact", { name: "A", email: "a@example.org", topic: "General question" })).status).toBe(400);
		const res = await submit("signup", { email: "ok@example.org", zip: "123", consent: "yes" });
		expect(await res.json()).toMatchObject({ message: "ZIP code should be five digits." });
	});

	it("drops fields the form doesn't have", async () => {
		await submit("contact", { name: "Eve", email: "eve@example.org", topic: "General question", message: "Hi", isAdmin: true, status: "reviewed" });
		const [row] = await rows("SELECT fields, status FROM submissions WHERE email = ?", "eve@example.org");
		expect(row.status).toBe("new");
		expect(JSON.parse(String(row.fields))).toEqual({ topic: "General question", message: "Hi" });
	});

	it("quietly discards honeypot submissions", async () => {
		const res = await submit("signup", { email: "bot@example.org", consent: "yes", website_url: "http://spam" });
		expect(res.status).toBe(200);
		expect(await rows("SELECT id FROM submissions WHERE email = ?", "bot@example.org")).toHaveLength(0);
	});

	describe("forum sign-ups", () => {
		const forum = (body: unknown, key: string | null = "test-forum-key") =>
			exports.default.fetch("https://forms.osaidefense.org/forum-signup", {
				method: "POST",
				headers: { "content-type": "application/json", ...(key === null ? {} : { authorization: `Bearer ${key}` }) },
				body: JSON.stringify(body),
			});

		it("adds someone who asked for updates", async () => {
			expect((await forum({ email: "Member@Example.org" })).status).toBe(200);
			expect((await rows("SELECT * FROM supporters WHERE email = ?", "member@example.org"))[0]).toMatchObject({ first_source: "forum", consent: 1, signups: 1 });
		});

		it("keeps what a supporter already told us on the website", async () => {
			await submit("signup", { email: "both@example.org", zip: "43215", roles: ["Developer"], consent: "yes", source: "join" });
			await forum({ email: "both@example.org" });
			const list = await rows("SELECT * FROM supporters WHERE email = ?", "both@example.org");
			expect(list).toHaveLength(1);
			expect(list[0]).toMatchObject({ zip: "43215", roles: '["Developer"]', first_source: "join", last_source: "forum", signups: 2 });
		});

		it("refuses a missing or wrong key, and bad emails", async () => {
			expect((await forum({ email: "no@example.org" }, null)).status).toBe(401);
			expect((await forum({ email: "no@example.org" }, "wrong")).status).toBe(401);
			expect((await forum({ email: "nope" })).status).toBe(400);
			expect((await forum(null)).status).toBe(400);
			expect(await rows("SELECT email FROM supporters WHERE email = ?", "no@example.org")).toHaveLength(0);
		});
	});

	it("emails the team about messages, but not about sign-ups", async () => {
		const send = vi.spyOn(env.EMAIL, "send").mockResolvedValue({ messageId: "test" });
		await submit("signup", { email: "quiet@example.org", consent: "yes" });
		expect(send).not.toHaveBeenCalled();
		const res = await submit("contact", { name: "Lee", email: "lee2@example.org", topic: "Press\nand media", message: "Interview request." });
		expect(res.status).toBe(200);
		await vi.waitFor(() => expect(send).toHaveBeenCalledOnce());
		expect(send.mock.calls[0][0]).toMatchObject({ to: "team@example.org", replyTo: "lee2@example.org", subject: "New contact message: Press and media" });
		expect((send.mock.calls[0][0] as { text: string }).text).toContain("Interview request.");
		send.mockRestore();
	});

	it("still accepts a message when the alert fails", async () => {
		const send = vi.spyOn(env.EMAIL, "send").mockRejectedValue(new Error("down"));
		const res = await submit("contact", { name: "Lee", email: "lee3@example.org", topic: "Other", message: "Hello." });
		expect(res.status).toBe(200);
		expect(await rows("SELECT id FROM submissions WHERE email = ?", "lee3@example.org")).toHaveLength(1);
		send.mockRestore();
	});

	it("refuses other websites", async () => {
		const res = await submit("signup", { email: "x@example.org", consent: "yes" }, { origin: "https://evil.example" });
		expect(res.status).toBe(403);
		expect(res.headers.get("access-control-allow-origin")).toBeNull();
	});

	it("rejects unknown forms, wrong methods and unreadable bodies", async () => {
		expect((await submit("admin", { email: "a@example.org" })).status).toBe(404);
		expect((await exports.default.fetch("https://forms.osaidefense.org/submit/signup")).status).toBe(405);
		expect((await submit("signup", "{not json")).status).toBe(400);
		expect((await submit("signup", { email: "a@example.org", consent: "yes", story: "x".repeat(40000) })).status).toBe(413);
	});

	it("limits each visitor to five submissions a minute", async () => {
		const statuses = [];
		for (let i = 0; i < 7; i++) statuses.push((await submit("signup", { email: `burst${i}@example.org`, consent: "yes" }, { ip: "198.51.100.7" })).status);
		expect(statuses.slice(0, 5)).toEqual([200, 200, 200, 200, 200]);
		expect(statuses.slice(5)).toEqual([429, 429]);
	});

	it("answers browser preflight checks", async () => {
		const res = await exports.default.fetch("https://forms.osaidefense.org/submit/signup", { method: "OPTIONS", headers: { origin: SITE } });
		expect(res.status).toBe(204);
		expect(res.headers.get("access-control-allow-methods")).toContain("POST");
	});
});
