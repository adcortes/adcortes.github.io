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

The test suite builds the site and serves the real static output, so it needs a browser:

```bash
pnpm exec playwright install chromium
```

## Structure

| Path            | What it holds                                            |
| --------------- | -------------------------------------------------------- |
| `src/content/`  | Every visible string, behind typed exports in `types.ts` |
| `src/layouts/`  | The document shell                                       |
| `src/styles/`   | Global stylesheets, layered (see below)                  |
| `src/scripts/`  | Scripts injected verbatim into the head, not processed    |
| `src/dev/`      | Development-only pages, never built                      |
| `src/assets/`   | Portrait and icons, processed by `astro:assets`          |
| `public/fonts/` | Self-hosted WOFF2 subsets and their licences             |
| `tests/`        | Playwright specs and the helpers they share              |

## Design tokens

Three layers, in one direction. Each reads the one above it and nothing below.

| Stylesheet        | Holds                                                               |
| ----------------- | ------------------------------------------------------------------- |
| `primitives.css`  | Raw values: the colour palettes and the 14-step type scale          |
| `semantic.css`    | Named roles — `--text`, `--accent`, `--profile-bg` — four times     |
| `foundations.css` | Type roles (`--fs-*`), spacing, layout, shape, motion, base styles  |
| `fonts.css`       | The ten `@font-face` rules                                          |

A component reads a semantic colour or an `--fs-*` role. It never reads a
primitive, a raw colour or a raw size. A component that needs a size the scale
does not have gets a new role token, not a one-off value.

Appearance is selected by two attributes on the root element, which is also
what makes all four combinations testable:

```html
<html data-palette="earth" data-mode="light">
```

Sections re-map the generic names inside their own scope via
`data-surface="profile"`, so a component reads `--text` and gets the right
colour for whichever band it sits on.

### Reviewing the tokens

`pnpm dev`, then open **`/dev/specimen`** — every type role at the current
viewport, all four palette × mode combinations side by side, all 37 semantic
colours in each, the section surfaces, and the spacing, shape and motion
values. Resize to see the tablet (< 1024px) and mobile (< 640px) repoints.

The specimen lives in `src/dev/`, outside Astro's router, and its route is
injected only when the command is `dev`. It is not in the production build, and
`tests/build.spec.ts` asserts that.

## Development principles

- Semantic HTML and web accessibility, verified rather than asserted.
- Responsive design, checked for reflow down to 320px.
- Progressive enhancement: the page is complete without JavaScript.
- Minimal client-side JavaScript.
- Reusable components and design tokens; no hard-coded colours or fonts in components.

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

## Licence

Original portfolio content, photography and visual design are protected. Third-party assets
retain their respective licences.
