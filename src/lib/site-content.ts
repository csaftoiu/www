/**
 * Editable site text. These JSON files are what the editor at /admin changes
 * (see public/admin/config.yml). Everything is checked here at build time: if
 * an edit leaves out something required, the build fails and the last good
 * version of the site stays live.
 */
import { z } from 'astro/zod';
import homeJson from '../content/site/home.json';
import principlesJson from '../content/site/principles.json';
import storiesJson from '../content/site/stories.json';
import explainersJson from '../content/site/explainers.json';

// House style: no em dashes. One typed in the editor becomes a comma.
const clean = (s: string) => s.trim().replace(/\s*\u2014\s*/g, ', ');
const text = z.string().min(1).transform(clean);
const optional = z
  .string()
  .nullish()
  .transform((s) => clean(s ?? ''));
/** A page on this site ("/join/") or a full https address. */
const link = z
  .string()
  .nullish()
  .transform((s) => (s ?? '').trim())
  .refine((s) => s === '' || /^\/(?!\/)/.test(s) || /^https:\/\//.test(s), 'Use a site path like /join/ or a full https:// address');

const heading = z.object({ eyebrow: text, title: text });
const section = heading.extend({ lede: text });

export const home = z
  .object({
    hero: z.object({ eyebrow: text, headline: text, headlineAccent: optional, lede: text }),
    thirtySeconds: z.array(z.object({ lead: text, text })).length(3),
    /** Free-form key messages under the hero. Hidden while the list is empty. */
    messages: z.object({
      eyebrow: optional,
      title: optional,
      lede: optional,
      items: z
        .array(z.object({ title: text, body: text, linkLabel: optional, linkUrl: link }))
        .nullish()
        .transform((v) => v ?? []),
    }),
    community: section,
    why: heading,
    washington: section,
    action: section,
    join: section.extend({ formTitle: text }),
  })
  .parse(homeJson);

export const { pillars, principles } = z
  .object({
    pillars: z
      .array(z.object({ key: text, title: text, body: text, detail: text, icon: z.enum(['price', 'key', 'hands', 'balance']) }))
      .min(1),
    principles: z.array(z.object({ title: text, body: text })).min(1),
  })
  .parse(principlesJson);

export const { stories } = z
  .object({
    stories: z
      .array(
        z.object({
          slug: z.string().regex(/^[a-z0-9-]+$/),
          name: text,
          role: text,
          sector: text,
          setting: text,
          wants: z.array(text).min(1),
          open: text,
          closed: text,
          accent: z.string().regex(/^#[0-9a-f]{6}$/i),
          glyph: z.enum(['cart', 'wrench', 'utensils', 'code', 'book', 'sprout', 'gear', 'cap', 'pulse']),
        }),
      )
      .min(1),
  })
  .parse(storiesJson);

export const { explainers } = z
  .object({
    explainers: z
      .array(
        z.object({
          id: z.string().regex(/^[a-z0-9-]+$/),
          q: text,
          short: text,
          plain: z
            .array(z.object({ kind: z.enum(['fact', 'research', 'argument', 'prediction', 'hypothetical', 'position']), text }))
            .min(1),
          technical: z
            .string()
            .nullish()
            .transform((s) => (s ? clean(s) : undefined)),
          sources: z
            .array(z.object({ label: text, url: z.string().url() }))
            .nullish()
            .transform((v) => (v?.length ? v : undefined)),
        }),
      )
      .min(1),
  })
  .parse(explainersJson);
