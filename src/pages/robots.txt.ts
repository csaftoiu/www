import type { APIRoute } from 'astro';

export const GET: APIRoute = ({ site }) => {
  const sitemap = new URL('/sitemap-index.xml', site);
  return new Response(`# OSAI Defense: everything here is public and meant to be read, cited and shared.
# Search engines and AI answer engines are welcome.
User-agent: *
Allow: /

Sitemap: ${sitemap.href}
`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
