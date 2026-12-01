// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// The site is served from https://miguelmalungo.github.io/BlocksExpanded/ (GitHub Pages).
// BASE_PATH=/ builds it for the root of a host, which is what the QA server uses.
const base = process.env.BASE_PATH ?? '/BlocksExpanded/';

// The project lives in a folder that iCloud syncs. A name ending in .nosync is left alone by
// iCloud, which otherwise makes conflict copies ("index 2.html") of files a build rewrites.
export default defineConfig({
  site: 'https://miguelmalungo.github.io',
  base,
  outDir: './dist.nosync',
  trailingSlash: 'always',
  integrations: [sitemap()],
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  build: { inlineStylesheets: 'auto' },
  devToolbar: { enabled: false },
  vite: { build: { chunkSizeWarningLimit: 900 } },
});
