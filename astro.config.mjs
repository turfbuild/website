// @ts-check
import { execFileSync } from 'node:child_process';
import { defineConfig } from 'astro/config';
import sitemap, { ChangeFreqEnum } from '@astrojs/sitemap';

// Per-page `lastmod` from git, so the sitemap says which pages actually changed
// rather than stamping the whole site with the build time. `/` maps to the repo
// HEAD (the home page composes ten components — any of them changing changes
// the page); every other URL maps to its own page source.
//
// NOTE: this needs real history. The deploy workflow sets `fetch-depth: 0` on
// checkout for exactly this reason — under the default shallow clone `git log`
// returns nothing for most paths and the lastmod would silently vanish in CI
// while still working locally. The `?? headDate()` fallback keeps the build green
// in any environment without git, at the cost of a coarse date.
/** @param {string[]} args */
const git = (args) => {
  try {
    const out = execFileSync('git', args, { encoding: 'utf8' }).trim();
    return out || undefined;
  } catch {
    return undefined;
  }
};
const headDate = () => git(['log', '-1', '--format=%cI']);
/** @param {string} path */
const fileDate = (path) => git(['log', '-1', '--format=%cI', '--', path]);

/** @param {string} pathname */
const sourceFor = (pathname) => {
  const rest = pathname.replace(/^\/|\/$/g, '');
  return rest === '' ? null : `src/pages/${rest}.astro`;
};

// Google ignores changefreq/priority; Bing and other crawlers still read them.
// Cheap to carry, so they're set to reflect real update cadence and importance.
const { WEEKLY, MONTHLY, YEARLY } = ChangeFreqEnum;
/** @type {Record<string, {priority: number, changefreq: ChangeFreqEnum}>} */
const WEIGHTS = {
  '/': { priority: 1.0, changefreq: WEEKLY },
  '/use-cases/': { priority: 0.9, changefreq: WEEKLY },
  '/compatibility/': { priority: 0.9, changefreq: WEEKLY },
  '/get-started/': { priority: 0.9, changefreq: WEEKLY },
  '/demo/': { priority: 0.8, changefreq: MONTHLY }, // the demos hub since 2026-11-07: three examples to run
  '/pricing/': { priority: 0.6, changefreq: MONTHLY },
  '/licensing/': { priority: 0.7, changefreq: MONTHLY },
  '/license/v1/': { priority: 0.5, changefreq: YEARLY }, // the Turf Community Edition License 1.0, word for word; a version never changes at its URL
  '/reference-architectures/': { priority: 0.8, changefreq: MONTHLY }, // the index of papers since 2026-11-16
  '/reference-architectures/metal-to-tokens/': { priority: 0.8, changefreq: MONTHLY },
  '/reference-architectures/agentic-iac-for-platform-teams/': { priority: 0.8, changefreq: MONTHLY },
  '/reference-architectures/pull-request-to-production/': { priority: 0.8, changefreq: MONTHLY },
  '/engine/': { priority: 0.9, changefreq: MONTHLY },
  '/contact/': { priority: 0.5, changefreq: YEARLY },
  '/community/': { priority: 0.6, changefreq: MONTHLY },
  '/privacy/': { priority: 0.3, changefreq: YEARLY },
  '/telemetry/': { priority: 0.3, changefreq: MONTHLY },
  '/security/': { priority: 0.5, changefreq: MONTHLY },
  '/security/hashicorp-2026-12/': { priority: 0.5, changefreq: WEEKLY }, // a dated notice, edited while HashiCorp's investigation is open
};

// Stable off-site URLs, and pages that moved. READMEs, the papers and the turf CLI print the
// off-site ones, so a target can change without touching any of them. The Discord invite lives ONLY here: rotate it here.
// The static build emits a meta-refresh page per route (dist/discord/index.html); the
// sitemap filter below keeps those pages out of the index.
const DISCORD_INVITE = 'https://discord.gg/U7CmJ2YV2y';
const REDIRECTS = {
  '/discord': DISCORD_INVITE,
  '/feedback': DISCORD_INVITE, // the turf CLI's Ctrl+K "Give Feedback" opens this
  '/newsletter': 'https://buttondown.com/turf',
  // The kagent paper's first URL (2026-11-16, as "An Agentic Infrastructure Control Plane").
  '/reference-architectures/agentic-infrastructure-control-plane': '/reference-architectures/agentic-iac-for-platform-teams/',
  // The Scalr walkthrough was a pre-1.0 recording, retired 2026-12-14. Released /guide skills print
  // this URL; it lands on the example until a new recording has a page.
  '/demo/scalr': 'https://github.com/turfbuild/turf-examples/tree/main/integrations/scalr',
  // The license terms: /license/ lands on the current version. Each version keeps its own URL
  // (/license/v1/), which the binaries, the installer and the LICENSE file print.
  '/license': '/license/v1/',
};
const isRedirect = (/** @type {string} */ page) =>
  Object.keys(REDIRECTS).some((route) => new URL(page).pathname === `${route}/`);

// The docs at /docs/ are a second Astro project (docs/, Starlight) built by `npm run build` after this
// one and copied into dist/docs by scripts/merge-docs.mjs. They carry their own sitemap
// (/docs/sitemap-index.xml, listed in public/robots.txt), so no /docs/ route or weight lives here.

// https://astro.build/config
export default defineConfig({
  site: 'https://turf.build', // apex custom domain — canonical URLs + sitemap. No `base`: served from root.
  // The build emits directory-style routes (`/docs/index.html`), so the canonical
  // and the sitemap both carry a trailing slash. `always` makes the dev server
  // enforce the same shape, so an internal link written without one fails locally
  // instead of silently costing a GitHub Pages 301 in production.
  trailingSlash: 'always',
  // Default compressHTML (true) trims whitespace at text↔inline-element boundaries, gluing words
  // together when the source wraps a <strong>/<a>/<code> onto its own line (e.g. "is<strong>planned").
  // Disable it so the browser's normal whitespace collapsing keeps a single space at those seams.
  compressHTML: false,
  // The only Markdown the site renders is the license text (src/content/license/), which must
  // come out character for character: no curly quotes, no dashes or ellipses swapped in.
  // Astro 7 marks this option deprecated in favor of `markdown.processor`
  // (`satteri({ features: { smartPunctuation: false } })` from @astrojs/markdown-satteri); move it
  // when dependencies are next touched. pages/license/v1.astro fails the build if the text changes.
  markdown: { smartypants: false },
  redirects: REDIRECTS,
  integrations: [
    sitemap({
      filter: (page) => !isRedirect(page),
      serialize(item) {
        const { pathname } = new URL(item.url);
        const source = sourceFor(pathname);
        const lastmod = (source ? fileDate(source) : headDate()) ?? headDate();
        return { ...item, ...WEIGHTS[pathname], ...(lastmod ? { lastmod } : {}) };
      },
    }),
  ],
});
