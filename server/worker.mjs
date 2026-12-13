const authRoutes = new Map([
  ['/auth/osai/login', '/sso/signin'],
  ['/auth/osai/logout', '/sso/signout'],
]);

export default {
  fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/auth/osai/')) return env.ASSETS.fetch(request);

    const headers = { 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' };
    const isLegacySession = url.pathname === '/auth/osai/session';
    const path = authRoutes.get(url.pathname);
    if (!isLegacySession && !path) {
      return new Response(null, { status: url.pathname === '/auth/osai/callback' ? 410 : 404, headers });
    }
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response(null, { status: 405, headers: { ...headers, Allow: 'GET, HEAD' } });
    }
    if (isLegacySession) {
      // Old open pages only clear their account controls after a successful JSON response.
      return new Response(request.method === 'HEAD' ? null : '{"user":null}', {
        headers: {
          ...headers,
          'Content-Type': 'application/json',
          'Set-Cookie': '__Host-osai-session=; Path=/; Max-Age=0; Secure; HttpOnly; SameSite=Lax',
        },
      });
    }

    const destination = new URL(path, env.OSAI_AUTH_URL);
    destination.searchParams.set('return', url.searchParams.get('return') || url.origin + '/');
    return new Response(null, { status: 302, headers: { ...headers, Location: destination.href } });
  },
};
