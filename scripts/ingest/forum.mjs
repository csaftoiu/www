#!/usr/bin/env node
/**
 * Community forum feed: the latest discussions from the OSAI Defense forum
 * (a ForumMagnum instance), for the "From the community" panels, plus its
 * wiki pages (in ForumMagnum a wiki page and a tag are the same thing).
 *
 *   Source: the forum's public GraphQL API at <PUBLIC_FORUM_URL>/graphql.
 *   Only public posts are returned. We keep the title, author, date, counts,
 *   a short plain-text excerpt and the link; the full discussion stays on
 *   the forum, and every card links through to it.
 *
 * Writes src/data/forum.json, which pages read at build time.
 * Pass --strict for a release refresh. The existing snapshot is preserved
 * unless both discussions and wiki data were fetched and checked.
 *
 * Env: PUBLIC_FORUM_URL (e.g. https://forum.osaidefense.org; unset = feature off),
 *      FORUM_VIEW (magic = most active, new, top; default magic),
 *      FORUM_LIMIT (default 10).
 */
import { createHash, randomUUID } from 'node:crypto';
import { readFile, rename, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { noEmDash } from '../lib/text.mjs';

const OUT = join(process.cwd(), 'src', 'data', 'forum.json');
const STRICT = process.argv.includes('--strict');
const RAW = (process.env.PUBLIC_FORUM_URL || '').trim().replace(/\/+$/, '');
const VIEW = ['magic', 'new', 'top'].includes(process.env.FORUM_VIEW) ? process.env.FORUM_VIEW : 'magic';
const LIMIT = Math.min(Math.max(Number(process.env.FORUM_LIMIT) || 10, 1), 20);

const FIELDS = `_id title slug pageUrl postedAt baseScore commentCount
  user { displayName }
  contents { plaintextDescription }
  tags { name slug }`;

// Current ForumMagnum takes a selector; older releases take input.terms. Try both.
const QUERIES = [
  `{ posts(selector: { ${VIEW}: {} }, limit: ${LIMIT}) { results { ${FIELDS} } } }`,
  `{ posts(input: { terms: { view: "${VIEW}", limit: ${LIMIT} } }) { results { ${FIELDS} } } }`,
];

const TAG_FIELDS = 'name slug postCount description { plaintextDescription }';
const tagQueries = (view, limit, fields) => [
  `{ tags(selector: { ${view}: {} }, limit: ${limit}) { results { ${fields} } } }`,
  `{ tags(input: { terms: { view: "${view}", limit: ${limit} } }) { results { ${fields} } } }`,
];

async function write(data) {
  const snapshot = JSON.stringify(data, noEmDash, 2) + '\n';
  const current = await readFile(OUT, 'utf8').catch((error) => {
    if (error.code !== 'ENOENT') throw error;
  });
  if (current !== snapshot) {
    const temp = `${OUT}.${randomUUID()}.tmp`;
    try {
      await writeFile(temp, snapshot, { flag: 'wx' });
      await rename(temp, OUT);
    } finally {
      await rm(temp, { force: true });
    }
  }
  if (STRICT) console.log(`forum: SHA-256 ${createHash('sha256').update(snapshot).digest('hex')}`);
}

/** Cut plain text to about n characters at a word boundary. */
function excerpt(text, n = 190) {
  // Drop footnote markers like [1], then collapse whitespace.
  const t = String(text || '').replace(/\[\d+\]/g, '').replace(/\s+/g, ' ').trim();
  if (t.length <= n) return t;
  const cut = t.slice(0, n);
  return cut.slice(0, Math.max(cut.lastIndexOf(' '), n - 30)).replace(/[\s,.;:]+$/, '') + '…';
}

async function query(base, q, key) {
  const res = await fetch(`${base}/graphql`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'user-agent': 'osaidefense-site-build' },
    body: JSON.stringify({ query: q }),
    redirect: 'error',
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) throw Object.assign(new Error(`HTTP ${res.status}`), { status: res.status });
  const body = await res.json();
  if (body.errors?.length) throw new Error(body.errors[0].message);
  const results = body.data?.[key]?.results;
  if (!Array.isArray(results)) throw new Error('unexpected response shape');
  return results;
}

/** Run the first query style this forum understands. */
async function firstOf(base, queries, key) {
  let err;
  for (const q of queries) {
    try {
      return await query(base, q, key);
    } catch (e) {
      err = e;
    }
  }
  throw err;
}

/** Pages about using the forum itself, not worth featuring on our site. */
const HELP_PAGES = new Set(['what-s-a-wikitag']);

/**
 * Wiki pages. `featured` are the ones the forum's admins mark as core topics,
 * topped up with the newest pages that have text. `index` maps every wiki page
 * slug to its name, so the glossary and bill pages can link to a match.
 */
async function wiki(origin) {
  const url = (slug) => `${origin}/tag/${encodeURIComponent(slug)}`;
  const tags = (view, limit, fields) => firstOf(origin, tagQueries(view, limit, fields), 'tags').catch((error) => {
    if (STRICT) throw error;
    return [];
  });
  const [core, newest, all] = await Promise.all([
    tags('coreTags', 12, TAG_FIELDS),
    tags('allPagesByNewest', 12, TAG_FIELDS),
    tags('allPagesByNewest', 500, 'name slug'),
  ]);
  if (STRICT && [core, newest, all].some((rows) => rows.some((t) => !t?.slug || !t?.name))) {
    throw new Error('incomplete wiki response');
  }
  const featured = new Map();
  for (const t of [...core, ...newest]) {
    const text = excerpt(t?.description?.plaintextDescription, 140);
    if (t?.slug && t.name && text && !HELP_PAGES.has(t.slug) && !featured.has(t.slug)) {
      featured.set(t.slug, { name: String(t.name), url: url(t.slug), excerpt: text, posts: Number(t.postCount) || 0 });
    }
  }
  const index = Object.fromEntries([...core, ...all].filter((t) => t?.slug && t.name).map((t) => [String(t.slug), String(t.name)]));
  if (STRICT && !Object.keys(index).length) throw new Error('empty wiki index');
  return { featured: [...featured.values()].slice(0, 6), index };
}

async function main() {
  if (!RAW) {
    if (STRICT) throw new Error('PUBLIC_FORUM_URL is required');
    await write({ enabled: false, items: [] });
    console.log('forum: PUBLIC_FORUM_URL not set, panels stay hidden');
    return;
  }
  let base;
  try {
    base = new URL(RAW);
    if (base.protocol !== 'https:' || base.username || base.password || base.search || base.hash) {
      throw new Error('must be an HTTPS URL without user info, query or fragment');
    }
  } catch (e) {
    if (STRICT) throw new Error('invalid PUBLIC_FORUM_URL');
    console.warn('forum: invalid PUBLIC_FORUM_URL; leaving the feed as it was');
    return;
  }
  const origin = base.origin;

  let results;
  try {
    results = await firstOf(origin, QUERIES, 'posts');
  } catch (e) {
    if (STRICT) throw e;
    // Behind a login (not open to the public yet): say so, so the site shows "opening soon".
    if (e.status === 401 || e.status === 403) {
      await write({ enabled: true, gated: true, url: origin, items: [] });
      console.warn(`forum: ${origin} is behind a login (HTTP ${e.status}); showing the "opening soon" section`);
      return;
    }
    console.warn(`forum: could not read ${origin}/graphql (${e.message}); keeping the last good feed`);
    try {
      await readFile(OUT);
    } catch {
      await write({ enabled: true, url: origin, items: [] });
    }
    return;
  }

  if (STRICT && (!results.length || results.some((p) => !p?._id || !p?.title?.trim()))) {
    throw new Error('empty or incomplete discussions response');
  }

  const items = results
    .filter((p) => p && p._id && p.title)
    .map((p) => {
      // Only ever link to the forum itself, whatever the API returns.
      let url = `${origin}/posts/${encodeURIComponent(p._id)}/${encodeURIComponent(p.slug || '')}`;
      try {
        const u = new URL(p.pageUrl);
        if (u.origin === origin && !u.username && !u.password && !u.search && !u.hash) url = u.href;
      } catch {}
      return {
        id: String(p._id),
        title: String(p.title).trim(),
        url,
        author: p.user?.displayName ? String(p.user.displayName) : null,
        postedAt: p.postedAt || null,
        comments: Number(p.commentCount) || 0,
        score: Number(p.baseScore) || 0,
        excerpt: excerpt(p.contents?.plaintextDescription),
        tags: (p.tags || []).slice(0, 2).map((t) => String(t.name)),
      };
    });

  const pages = await wiki(origin);
  await write({ enabled: true, url: origin, view: VIEW, items, wiki: pages });
  console.log(
    `forum: ${items.length} discussions (${VIEW}), ${pages.featured.length} featured wiki pages, ${Object.keys(pages.index).length} wiki pages indexed from ${origin}`,
  );
}

main().catch((e) => {
  if (STRICT) process.exitCode = 1;
  console.warn(`forum: ${e.message}; keeping the last good feed`);
});
