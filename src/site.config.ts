import forum from './data/forum.json';

/**
 * Site-wide settings. Anything that talks to an outside service stays unset
 * until the OSAI Defense team configures it, and the site says so honestly
 * instead of pretending a form or feed is live.
 */
export const site = {
  name: 'OSAI Defense',
  url: import.meta.env.SITE.replace(/\/+$/, ''),
  tagline: 'AI is too important to be controlled by too few.',
  description:
    'OSAI Defense defends open-weight AI, open-source software, fair competition and every American’s ability to build with and benefit from artificial intelligence.',

  /**
   * Pre-launch mode shows a slim notice on every page saying content is in
   * editorial review. Turn it off once the team has signed off.
   */
  prelaunch: true,

  /**
   * Form submissions (signup, coalition, story, contact) POST JSON here.
   * Set PUBLIC_FORMS_ENDPOINT at build time, e.g. the forms Worker in
   * services/forms. When unset, forms render disabled with a clear notice.
   */
  formsEndpoint: import.meta.env.PUBLIC_FORMS_ENDPOINT as string | undefined,

  /** Cloudflare Turnstile site key for the forms, if configured. */
  turnstileSiteKey: import.meta.env.PUBLIC_TURNSTILE_SITE_KEY as string | undefined,

  /** Public contact email. Leave unset until a real inbox exists. */
  contactEmail: import.meta.env.PUBLIC_CONTACT_EMAIL as string | undefined,

  /**
   * Privacy-friendly analytics (Plausible-compatible domain or Cloudflare
   * Web Analytics token). Nothing loads unless one is set.
   */
  plausibleDomain: import.meta.env.PUBLIC_PLAUSIBLE_DOMAIN as string | undefined,
  cfAnalyticsToken: import.meta.env.PUBLIC_CF_ANALYTICS_TOKEN as string | undefined,

  /**
   * The community forum (ForumMagnum) at its own subdomain, e.g.
   * https://forum.osaidefense.org. When set, "Community" appears in the
   * menus and the "From the community" panels show its latest discussions.
   */
  chatUrl: (import.meta.env.PUBLIC_CHAT_URL as string | undefined) || 'https://osai-defense-chat.zapto.org',
  authUrl: (import.meta.env.PUBLIC_AUTH_URL as string | undefined)?.replace(/\/+$/, ''),
  rocketUrl: (import.meta.env.PUBLIC_ROCKET_URL as string | undefined) || undefined,
  forumUrl: (import.meta.env.PUBLIC_FORUM_URL as string | undefined)?.replace(/\/+$/, '') || undefined,

  social: {
    github: 'https://github.com/OSAIDefense',
    x: 'https://x.com/OSAIDefense',
    instagram: 'https://www.instagram.com/osaidefense',
  },
} as const;

export type NavLink = { label: string; href: string; blurb?: string };
export type NavItem = NavLink | (NavLink & { children: NavLink[] });

// Still behind a login: link to the "opening soon" section, not the login page.
const forumSoon = Boolean(site.forumUrl) && (forum as { gated?: boolean }).gated === true;

export const nav: NavItem[] = [
  {
    label: 'The Issue',
    href: '/why-open-ai/',
    children: [
      { label: 'Why Open Models', href: '/why-open-ai/', blurb: 'The case in four principles' },
      { label: 'Open Models Explained', href: '/open-ai-explained/', blurb: 'Plain-English answers' },
      { label: 'Who This Affects', href: '/who-this-affects/', blurb: 'Stories beyond Silicon Valley' },
    ],
  },
  {
    label: 'Policy Tracker',
    href: '/policy-tracker/',
    children: [
      { label: 'Reviewed Tracker', href: '/policy-tracker/', blurb: 'Hand-verified bills that matter most' },
      { label: 'Every AI Bill', href: '/policy-tracker/all-legislation/', blurb: 'All-in-one feed: Congress and 50 states' },
      { label: 'Congress & Executive', href: '/policy-tracker/federal/', blurb: 'House, Senate and executive actions' },
      { label: 'State by State', href: '/policy-tracker/state/', blurb: 'All 50 statehouses on a map' },
      { label: 'Money & Influence', href: '/influence/', blurb: 'Lobbying, FEC and state disclosures' },
    ],
  },
  {
    label: 'Take Action',
    href: '/take-action/',
    children: [
      { label: 'Action Center', href: '/take-action/', blurb: 'Start here' },
      { label: 'Find Your Representatives', href: '/take-action/find-your-representatives/', blurb: 'Look up by ZIP code' },
      { label: 'Campaigns', href: '/campaigns/', blurb: 'Active calls to action' },
    ],
  },
  {
    label: 'Learn',
    href: '/research/',
    children: [
      { label: 'Research & Insights', href: '/research/', blurb: 'Briefs, analysis and commentary' },
      { label: 'Resources', href: '/resources/', blurb: 'Official sources, guides and glossary' },
      { label: 'Glossary', href: '/resources/glossary/', blurb: 'AI policy terms in plain English' },
      { label: 'Press Kit', href: '/resources/press/', blurb: 'For journalists and partners' },
    ],
  },
  ...(forumSoon
    ? [{ label: 'Community', href: '/#community' }]
    : site.forumUrl
      ? [
          {
            label: 'Community',
            href: site.forumUrl,
            children: [
              { label: 'Forum', href: site.forumUrl, blurb: 'Debate AI policy with the community' },
              { label: 'Wiki', href: `${site.forumUrl}/tags/all`, blurb: 'Reference pages anyone can improve' },
              { label: site.rocketUrl ? 'Mattermost' : 'Chat', href: site.chatUrl, blurb: 'Chat with the OSAI Defense community' },
              ...(site.rocketUrl ? [{ label: 'Rocket.Chat', href: site.rocketUrl }] : []),
            ],
          },
        ]
      : []),
  {
    label: 'About',
    href: '/about/',
    children: [
      { label: 'About OSAI Defense', href: '/about/', blurb: 'Mission, approach and standards' },
      { label: 'Our Principles', href: '/principles/', blurb: 'The policy framework' },
      { label: 'Join the Coalition', href: '/join/', blurb: 'Organizations and supporters' },
      { label: 'Contact', href: '/contact/', blurb: 'Press, policy and general inquiries' },
    ],
  },
] as const;
