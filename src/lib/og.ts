import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';

const font = (pkg: string, file: string) => readFile(join(process.cwd(), 'node_modules', '@fontsource', pkg, 'files', file));

let fonts: Awaited<ReturnType<typeof loadFonts>> | null = null;
async function loadFonts() {
  return [
    { name: 'Serif', data: await font('source-serif-4', 'source-serif-4-latin-800-normal.woff'), weight: 800 as const, style: 'normal' as const },
    { name: 'Serif', data: await font('source-serif-4', 'source-serif-4-latin-700-normal.woff'), weight: 700 as const, style: 'normal' as const },
    { name: 'Sans', data: await font('public-sans', 'public-sans-latin-700-normal.woff'), weight: 700 as const, style: 'normal' as const },
    { name: 'Sans', data: await font('public-sans', 'public-sans-latin-600-normal.woff'), weight: 600 as const, style: 'normal' as const },
  ];
}

type Node = { type: string; props: Record<string, unknown> };

// The site's open-ring mark (src/components/Logo.astro), in white with light-blue nodes for the navy card.
const MARK =
  'data:image/svg+xml;base64,' +
  Buffer.from(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><path d="M20 4.5a15.5 15.5 0 1 1-13.4 7.7" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round"/><circle cx="6.6" cy="12.2" r="3.1" fill="#5b8cff"/><circle cx="20" cy="20" r="4.2" fill="#fff"/><circle cx="12.3" cy="5.9" r="1.7" fill="#5b8cff"/></svg>',
  ).toString('base64');
const h = (type: string, style: Record<string, unknown>, children?: unknown): Node => ({ type, props: { style, children } });

export type Chip = { label: string; tone?: 'law' | 'proposed' | 'not-law' | 'plain' };
export type Card = { kicker: string; title: string; footer?: string; chips?: Chip[] };

const CHIP: Record<NonNullable<Chip['tone']>, Record<string, string>> = {
  law: { background: '#e8f5ee', color: '#11663f', border: '2px solid #e8f5ee' },
  proposed: { background: '#1f5fff', color: '#ffffff', border: '2px solid #1f5fff' },
  'not-law': { background: '#fbe9e7', color: '#a32a20', border: '2px solid #fbe9e7' },
  plain: { background: 'transparent', color: '#ffffff', border: '2px solid rgba(255,255,255,0.45)' },
};

const explicitSite = import.meta.env.PUBLIC_SITE_URL;
const previewHostname = explicitSite ? new URL(explicitSite).host : 'osaidefense.org';

const titleSize = (t: string) => (t.length > 90 ? 50 : t.length > 64 ? 58 : t.length > 40 ? 66 : 76);

/** 1200×630 share card in the site's visual language. */
export async function renderCard({ kicker, title, footer, chips = [] }: Card) {
  fonts ??= await loadFonts();
  const dots: Node[] = [];
  let seed = 11;
  const r = () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);
  for (let i = 0; i < 70; i++) {
    const s = 4 + r() * 8;
    dots.push(
      h('div', {
        position: 'absolute',
        left: 760 + r() * 420,
        top: r() * 630,
        width: s,
        height: s,
        borderRadius: 999,
        background: r() > 0.75 ? '#ffffff' : '#5b8cff',
        opacity: 0.35 + r() * 0.5,
      }),
    );
  }
  const tree = h(
    'div',
    {
      // Satori adds padding to width and height, so size the box to the canvas minus padding.
      width: 1200 - 144,
      height: 630 - 128,
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'space-between',
      padding: '64px 72px',
      background: 'linear-gradient(135deg, #0a1730 0%, #11223f 55%, #1b3157 100%)',
      color: '#ffffff',
      position: 'relative',
      fontFamily: 'Sans',
    },
    [
      h('div', { position: 'absolute', left: 0, top: 0, width: 1200, height: 630, display: 'flex' }, dots),
      h('div', { display: 'flex', alignItems: 'center', gap: 14 }, [
        { type: 'img', props: { src: MARK, width: 44, height: 44, style: { width: 44, height: 44 } } },
        h('div', { fontSize: 28, fontWeight: 700, letterSpacing: 1 }, 'OSAI'),
        h('div', { fontSize: 30, fontFamily: 'Serif', fontWeight: 700 }, 'Defense'),
      ]),
      h('div', { display: 'flex', flexDirection: 'column', gap: 18, maxWidth: 900 }, [
        h('div', { display: 'flex', alignItems: 'center', gap: 14 }, [
          h('div', { width: 36, height: 4, background: '#5b8cff', display: 'flex' }),
          h('div', { fontSize: 24, fontWeight: 700, color: '#8fb0ff', letterSpacing: 3, textTransform: 'uppercase' }, kicker),
        ]),
        h('div', { fontSize: titleSize(title), fontFamily: 'Serif', fontWeight: 800, lineHeight: 1.06, letterSpacing: -1.5 }, title),
        ...(chips.length
          ? [
              h(
                'div',
                { display: 'flex', gap: 12, marginTop: 6 },
                chips.map((c) =>
                  h('div', { display: 'flex', padding: '8px 18px', borderRadius: 999, fontSize: 22, fontWeight: 700, letterSpacing: 0.5, ...CHIP[c.tone ?? 'plain'] }, c.label),
                ),
              ),
            ]
          : []),
      ]),
      h('div', { display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 24, fontWeight: 600, color: '#c4cfe3' }, [
        h('div', {}, footer ?? 'AI is too important to be controlled by too few.'),
        h('div', { color: '#ffffff', fontWeight: 700 }, previewHostname),
      ]),
    ],
  );
  const svg = await satori(tree as never, { width: 1200, height: 630, fonts });
  return new Resvg(svg, { fitTo: { mode: 'width', value: 1200 } }).render().asPng();
}
