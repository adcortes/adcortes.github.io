// @ts-check
import { readFileSync } from "node:fs";

import sitemap from "@astrojs/sitemap";
import { defineConfig } from "astro/config";

/*
 * Routes available only while developing: the design-token specimen, and the
 * CV document that `pnpm cv` renders to PDF.
 *
 * They live in src/dev/ rather than src/pages/, so Astro's file-based router
 * never sees them and `astro build` cannot emit them. This integration injects
 * the routes when the command is `dev` and at no other time — so they are
 * absent from the static output, and absent from `astro preview`, which serves
 * dist/. `astro check` still type-checks the files, because tsconfig includes
 * them regardless of routing.
 *
 * For the CV there is a second reason: the public deliverable is the PDF,
 * and there is to be no public HTML CV page.
 *
 * tests/build.spec.ts asserts the routes are not in the build.
 */
/** @type {import("astro").AstroIntegration} */
const devRoutes = {
  name: "dev-routes",
  hooks: {
    "astro:config:setup"({ command, injectRoute }) {
      if (command !== "dev") return;
      injectRoute({ pattern: "/dev/specimen", entrypoint: "./src/dev/specimen.astro" });
      injectRoute({ pattern: "/dev/cv", entrypoint: "./src/dev/cv.astro" });
    },
  },
};

/*
 * Injected rather than written in BaseLayout: Astro emits the CSP meta after
 * the author's head markup, so a tag there would be parsed before the policy
 * exists.
 */
/** @param {string} file */
const inlineScript = (file) =>
  readFileSync(new URL(`./src/scripts/${file}`, import.meta.url), "utf8");

/** @type {import("astro").AstroIntegration} */
const headScripts = {
  name: "head-scripts",
  hooks: {
    "astro:config:setup"({ injectScript }) {
      injectScript("head-inline", inlineScript("appearance.js"));
      injectScript("head-inline", inlineScript("menu.js"));
      injectScript("head-inline", inlineScript("scroll.js"));
    },
  },
};

export default defineConfig({
  integrations: [
    devRoutes,
    headScripts,
    /* Astro emits the 404 as a page like any other; a sitemap entry for an
       error response is an instruction to crawl one. */
    sitemap({ filter: (page) => !page.endsWith("/404") }),
  ],
  /*
   * The production domain, and the only place it is written down: canonical
   * links, Open Graph URLs, the sitemap and robots.txt all derive from it.
   * Served from the root, so there is no `base` path to set.
   */
  site: "https://adcortes.com",
  output: "static",
  trailingSlash: "ignore",
  build: {
    /* One request for a page this small; no separate stylesheet round-trip. */
    inlineStylesheets: "always",
  },
  /*
   * Astro emits a per-page <meta http-equiv> Content-Security-Policy with
   * SHA-256 hashes for every script and style it processes, so no hash is
   * maintained by hand and 'unsafe-inline' is never needed.
   *
   * The one constraint this puts on the source: component scripts must not use
   * `is:inline`. Astro does not process those, cannot hash them, and the
   * generated policy will block them.
   */
  security: {
    csp: {
      /*
       * Cloudflare Web Analytics, the only third-party origin on the site: the
       * beacon is fetched from one host and reports to another.
       *
       * `resources` REPLACES Astro's default sources for script-src instead of
       * adding to them, and does not imply 'self' — hence the explicit entry.
       * The generated hashes are a separate list and are unaffected.
       */
      scriptDirective: {
        resources: ["'self'", "https://static.cloudflareinsights.com"],
      },
      /* There is no default-src, so connect-src was previously unrestricted:
         naming the beacon's endpoint narrows the policy rather than widening it. */
      directives: ["connect-src 'self' https://cloudflareinsights.com"],
    },
  },
  /*
   * There is no Markdown content, and Shiki's inline styles are incompatible
   * with the CSP above. Turning it off removes a build warning rather than
   * leaving a standing one to be re-read every build.
   */
  markdown: {
    syntaxHighlight: false,
  },
});
