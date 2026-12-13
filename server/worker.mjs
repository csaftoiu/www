const authRoutes = new Map([
  ['/auth/osai/login', '/sso/signin'],
  ['/auth/osai/logout', '/sso/signout'],
]);

export default {
  fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/auth/osai/')) return env.ASSETS.fetch(request);

    const headers = { 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' };
    const path = authRoutes.get(url.pathname);
    if (!path) {
      const retired = url.pathname === '/auth/osai/session' || url.pathname === '/auth/osai/callback';
      return new Response(null, { status: retired ? 410 : 404, headers });
    }
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response(null, { status: 405, headers: { ...headers, Allow: 'GET, HEAD' } });
    }

    const destination = new URL(path, env.OSAI_AUTH_URL);
    destination.searchParams.set('return', url.searchParams.get('return') || url.origin + '/');
    return new Response(null, { status: 302, headers: { ...headers, Location: destination.href } });
  },
};
