import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import sirv from 'sirv';
import { createAuth } from './auth.mjs';

const { OSAI_WWW_URL = 'https://osai-defense.zapto.org', PORT = '8873' } = process.env;
const auth = createAuth({ OSAI_CHAT_BACKEND_URL: 'http://127.0.0.1:8872', ...process.env }, { coalesceProfileRefresh: true });
const dist = new URL('../dist/', import.meta.url);
const serve = sirv(fileURLToPath(dist), { etag: true });
const notFound = await readFile(new URL('404.html', dist));

createServer(async (req, res) => {
  const url = new URL(req.url, OSAI_WWW_URL);
  if (!url.pathname.startsWith('/auth/osai/')) {
    serve(req, res, () => res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' }).end(notFound));
    return;
  }
  const response = await auth({ url: url.href, method: req.method, headers: new Headers(req.headers) });
  for (const [name, value] of response.headers) {
    if (name !== 'set-cookie') res.setHeader(name, value);
  }
  const cookies = response.headers.getSetCookie();
  if (cookies.length) res.setHeader('Set-Cookie', cookies);
  res.writeHead(response.status).end(response.body ? Buffer.from(await response.arrayBuffer()) : undefined);
}).listen(Number(PORT), '127.0.0.1');
