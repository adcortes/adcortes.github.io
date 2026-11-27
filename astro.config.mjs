// @ts-check
import { defineConfig } from "astro/config";

export default defineConfig({
  /*
   * A GitHub Pages *user* site (repo `adcortes.github.io`) is served from the
   * domain root, so there is no `base` path to set. Canonical and Open Graph
   * URLs are derived from this value in BaseLayout.astro.
   */
  site: "https://adcortes.github.io",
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
    csp: true,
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
