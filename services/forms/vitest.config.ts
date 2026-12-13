import { cloudflareTest, readD1Migrations } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vite-plus";

const migrations = await readD1Migrations("./migrations");

export default defineConfig({
	plugins: [
		cloudflareTest({
			config: true,
			miniflare: { bindings: { TEST_MIGRATIONS: migrations, FORUM_KEY: "test-forum-key", ALERT_TO: "team@example.org" } },
		}),
	],
	test: { setupFiles: ["./test/apply-migrations.ts"] },
});
