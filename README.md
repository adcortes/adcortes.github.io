# Adriana Cortes — Personal Portfolio

Personal portfolio showcasing my work across UX engineering, UI development, design systems and
web accessibility.

## Tech stack

- Astro — static output, no adapter
- TypeScript, strict
- Native CSS
- Playwright
- pnpm

## Getting started

Requirements: Node.js 24 and pnpm.

```bash
pnpm install
pnpm dev
```

## Development commands

| Command        | Description                                    |
| -------------- | ---------------------------------------------- |
| `pnpm dev`     | Start the development server                   |
| `pnpm check`   | Run Astro and TypeScript checks                |
| `pnpm build`   | Generate the static website                    |
| `pnpm preview` | Preview the production build                   |
| `pnpm test`    | Run the Playwright suite against a fresh build |
| `pnpm cv`      | Regenerate the CV PDF from its HTML source     |

The test suite builds the site and serves the real static output, so it needs a browser:

```bash
pnpm exec playwright install chromium
```

## The CV

The CV is a separate document, not a view of the site. Its content lives in
`src/content/cv.ts`, its markup in `src/dev/cv.astro` and its print styles in
`src/dev/cv.css`, with its own typography and spacing values rather than the
site's appearance tokens — a fixed-A4 document has no palette, mode or text-size
control to read.

`src/dev/` is injected only when the command is `dev`, so there is no public HTML
CV. Preview it at `/dev/cv` while `pnpm dev` is running; `pnpm cv` renders the
same route to a tagged PDF with the Chromium that Playwright installs, and
reports the page count, size, structure and links it produced.

### Publishing a new version

`pnpm cv` writes to `docs/cv/`, which is git-ignored: a PDF, a markdown draft of
the same content, and a preview strip rendered at the print width so a bad page
break is visible without opening the PDF. Nothing there is published.

The published file is `public/adriana-cortes-cv.pdf`, and it gets there by hand:

```bash
pnpm cv                                             # 1. render to docs/cv/
open docs/cv/cv-preview.png docs/cv/adriana-cortes-cv.pdf   # 2. review
cp docs/cv/adriana-cortes-cv.pdf public/            # 3. publish, once approved
```

No script does step 3. The CV carries factual claims about a person's career,
so a human reads the document before it replaces the one being handed to
employers — a build that regenerated it would publish an unreviewed edit.

The filename is `cv.meta.fileName` in `src/content/cv.ts`, which is also where
the masthead's download link gets its `href`. Renaming the file means editing
that field and re-running the steps above; `tests/cv.spec.ts` fails if the
published PDF and the markup disagree.

To change the CV: edit `src/content/cv.ts`, check `/dev/cv`, run `pnpm cv`, then
publish as above.

## Structure

| Path            | What it holds                                            |
| --------------- | -------------------------------------------------------- |
| `src/content/`  | Every visible string, behind typed exports in `types.ts` |
| `src/pages/`    | The home page, the 404, the accessibility statement, `robots.txt` |
| `src/components/` | Section and control components                         |
| `src/layouts/`  | The document shell                                       |
| `src/styles/`   | Global stylesheets, layered (see below)                  |
| `src/scripts/`  | Scripts injected verbatim into the head, not processed    |
| `src/dev/`      | Development-only pages, never built                      |
| `src/assets/`   | Portrait and icons, with the icons' licences             |
| `public/fonts/` | Self-hosted WOFF2 subsets and their licences             |
| `scripts/`      | One-off asset generation, not part of the build          |
| `tests/`        | Playwright specs and the helpers they share              |
| `.github/workflows/` | The manual GitHub Pages deployment                  |

## Design tokens

Three layers, in one direction. Each reads the one above it and nothing below.

| Stylesheet        | Holds                                                               |
| ----------------- | ------------------------------------------------------------------- |
| `primitives.css`  | Raw values: 74 palette colours and the 14-step type scale           |
| `semantic.css`    | Forty named roles — `--text`, `--accent`, `--profile-bg` — four times |
| `foundations.css` | Type roles (`--fs-*`), spacing, layout, shape, motion, base styles  |
| `fonts.css`       | The ten `@font-face` rules                                          |

A component reads a semantic colour or an `--fs-*` role. It never reads a
primitive, a raw colour or a raw size. A component that needs a size the scale
does not have gets a new role token, not a one-off value.

Appearance is selected by two attributes on the root element, which is also
what makes all four combinations testable:

```html
<html data-palette="warm" data-mode="light">
```

Sections re-map the generic names inside their own scope via
`data-surface="profile"`, so a component reads `--text` and gets the right
colour for whichever band it sits on.

## Appearance

Three preferences — colour palette, light/dark mode and text size — are
restored from `localStorage` before the first paint and changed by the controls
in the header and the floating cluster.

### The defaults live in one place

`appearanceDefaults` in [`src/content/site.ts`](src/content/site.ts) is the
single source. Editing it changes the attributes the server renders, the state
the controls start in, and what the restore falls back to when nothing is
stored. Nothing else needs touching.

```ts
export const appearanceDefaults: AppearanceDefaults = {
  palette: "warm",
  mode: "light",
  textSize: "1",
};
```

`src/scripts/appearance.js` deliberately holds **no default of its own**. It
holds three allowlists saying which values are *permitted* — the palettes, the
modes and the five text-size steps — and validates both the stored value and
the configured one against them, so neither a hand-edited `localStorage` entry
nor a typo in `site.ts` can put the page into a state this build has no tokens
for. A configured value outside its allowlist is left as rendered, so the
misconfiguration shows rather than being papered over.

Those allowlists are not reachable from TypeScript, so `tests/appearance.spec.ts`
asserts that each configured default is one of the values the script accepts.

One value the centralization does not reach: `--ts` in `foundations.css`. A
stylesheet cannot read a TypeScript module without build-time templating, and
a `style` attribute would be dropped by the CSP — so the no-script page renders
unscaled whatever `textSize` says. That is a difference between the baseline and
the enhanced page, not a second copy of the value: `foundations.css` says "no
scaling" rather than "the default is 1", and stays correct when the default
changes.

Restoring never writes. Nothing is persisted until a visitor actually chooses
something.

### Reviewing the tokens

`pnpm dev`, then open **`/dev/specimen`** — every type role at the current
viewport, all four palette × mode combinations side by side, all forty semantic
colours in each, all 74 primitives as lightness ladders, the section surfaces,
and the spacing, shape and motion values. Resize to see the tablet (< 1024px)
and mobile (< 640px) repoints.

The specimen lives in `src/dev/`, outside Astro's router, and its route is
injected only when the command is `dev`. It is not in the production build, and
`tests/build.spec.ts` asserts that.

Its colour lists are hand-maintained copies of the stylesheets, so
`tests/tokens.spec.ts` asserts they match exactly, in both directions — a token
added to a stylesheet but not here would otherwise go unreviewed in the one
place built to review it, and a swatch naming a token that no longer exists
draws transparent.

### Brand assets

The favicons and the Open Graph card are derived from the tokens above rather
than drawn by hand: the wordmark and the masthead's own typography, set in the
real WOFF2 binaries from `public/fonts/`. Regenerate them after a change to
either:

```bash
node scripts/generate-brand-assets.mjs
```

It typesets in Chromium, which Playwright already provides, so nothing is
installed for it. The outputs are `public/favicon.ico` (16/32/48),
`public/favicon-32.png`, `public/apple-touch-icon.png` and
`public/og-card.png`.

## Progressive enhancement

The page renders as complete HTML with no JavaScript. Three small scripts in
`src/scripts/` are injected into the head and enhance it:

| Script | Adds |
|---|---|
| `appearance.js` | Restores and changes palette, mode and text size |
| `menu.js`       | The mobile navigation panel |
| `scroll.js`     | The one-time section reveal and the back-to-top control |

Controls that need scripting are **absent, not broken**, when it is off: the
stylesheet reveals them only once the script has set a readiness flag, after it
has reflected the restored state onto them. The same rule covers destinations —
a link whose target does not exist yet renders as a `span` rather than a dead
anchor.

## Accessibility

WCAG 2.2 AA is the baseline, and it is verified rather than asserted: no
conformance claim appears on the site. `/accessibility` says what is in place
and what has not been tested; the footer links it rather than summarising it.

What the suite covers: landmarks and heading order, a single `h1`, the skip
link, every in-page destination resolving, focus staying clear of the sticky
header (SC 2.4.11), touch-target sizes, reflow to 320px, and 116 contrast
ratios measured from real pixels across all four palette × mode combinations.
Movement is opt-in under `prefers-reduced-motion: no-preference`.

## Development principles

- Semantic HTML and web accessibility, verified rather than asserted.
- Responsive design, checked for reflow down to 320px.
- Progressive enhancement: the page is complete without JavaScript.
- Minimal client-side JavaScript.
- Reusable components and design tokens; no hard-coded colours or fonts in components.

## Deployment

Static output to GitHub Pages at `https://adcortes.com`, with GitHub Actions as
the publishing source.

`.github/workflows/deploy.yml` runs on `workflow_dispatch` **only**, and fails
the run if it is dispatched from any branch other than `main`. A merge does not
publish anything; somebody has to ask. No `CNAME` file is committed — with
Actions as the publishing source GitHub neither writes nor reads one, and the
custom domain lives in the repository settings.

`site` in `astro.config.mjs` is the only place the production domain is
written. Canonical links, Open Graph URLs, the sitemap and the `Sitemap:` line
in `robots.txt` all derive from it.

`published` in `src/content/site.ts` is the publication switch: while it is
false, every page renders `noindex`. No page sets that flag itself — the one
exception is the 404, which passes `neverIndex` to the layout and stays out of
the index permanently. `robots.txt` disallows nothing, deliberately: a crawler
has to fetch a page to read the directive.

## Content Security Policy

The build emits a per-page CSP with SHA-256 hashes for every script and style Astro processes,
so no hash is maintained by hand and `'unsafe-inline'` is never needed. Three consequences for
anyone editing this code.

Inline `style` attributes are dropped silently — anything that varies per element travels as a
class or a data attribute and is resolved in a stylesheet. Setting a custom property through the
CSSOM is unaffected; only parsed markup is policed.

A component script must not use `is:inline`: Astro hashes only the scripts it processes, so such
a script's inline content never enters `script-src` and the browser blocks it.

A script that must run before the first paint is injected with `injectScript("head-inline", …)`
from a file in `src/scripts/`. Astro digests that content into `script-src` and emits it inside
its own head block, after the generated meta tag — which is what puts it under the policy. A
file in `public/` loaded with `<script is:inline src>` is a different case and still the wrong
one: `'self'` would allow the fetch, but Astro emits all of its head content after the author's
markup, so such a tag is parsed before the policy exists and is never covered by it.

`tests/csp.spec.ts` guards all of it, including the hash and the ordering.

## Fonts

Manrope, Playfair Display and DM Mono, all under the SIL Open Font License 1.1 and self-hosted
as Latin and Latin Extended WOFF2 subsets. Licences, exact copyright notices and the subsetting
recipe are in [`public/fonts/LICENSES.md`](public/fonts/LICENSES.md).

## Licence and third-party assets

Original portfolio content, photography and visual design are protected. Third-party assets
retain their respective licences:

| Asset | Terms |
|---|---|
| Manrope, Playfair Display, DM Mono | SIL Open Font License 1.1 — [`public/fonts/LICENSES.md`](public/fonts/LICENSES.md) |
| GitHub and LinkedIn brand marks | Trademarks of their holders, used to link to owned profiles — [`src/assets/icons/LICENSES.md`](src/assets/icons/LICENSES.md) |

Every other icon was drawn for this site.
