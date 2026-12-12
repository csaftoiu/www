import text from '../data/llms.txt?raw';

export function GET() {
  const explicitSite = import.meta.env.PUBLIC_SITE_URL;
  const body = explicitSite ? text.replaceAll('(https://osaidefense.org/', '(' + new URL(explicitSite).origin + '/') : text;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
