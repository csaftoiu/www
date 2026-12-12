// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

import react from '@astrojs/react';

export default defineConfig({
  site: process.env.PUBLIC_SITE_URL || 'https://osai-defense.zapto.org',
  trailingSlash: 'ignore',
  integrations: [sitemap(), react()],
  // Inline the site's small stylesheets so they don't delay the first paint.
  build: { format: 'directory', inlineStylesheets: 'always' },
});