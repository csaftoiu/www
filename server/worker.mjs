import { createAuth } from './auth.mjs';

let auth;
export default {
  async fetch(request, env) {
    if (!new URL(request.url).pathname.startsWith('/auth/osai/')) return env.ASSETS.fetch(request);
    try {
      if (!env.OSAI_ADMIN_MM_ID) throw new Error("Website admin binding is required");
      auth ??= createAuth(env);
      return await auth(request);
    } catch {
      return new Response(null, { status: 503, headers: { 'Cache-Control': 'no-store' } });
    }
  },
};
