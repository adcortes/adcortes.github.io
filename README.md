# Adriana Cortes — Personal Portfolio

My personal website, [adcortes.com](https://adcortes.com), built with Astro, TypeScript and native CSS.

## Tech stack

- Astro
- TypeScript
- Native CSS
- Playwright
- pnpm

## Implementation

- Static site generation with minimal client-side JavaScript.
- Semantic HTML and progressive enhancement.
- Reusable components and CSS design tokens.
- Responsive layouts with customisable colour palettes, light and dark modes, and text sizes.
- WCAG 2.2 AA as an accessibility target.
- Automated functional and accessibility testing with Playwright.

## Getting started

Requires Node.js 24 and pnpm.

```bash
pnpm install
pnpm dev
```

## Development

| Command        | Description                     |
| -------------- | ------------------------------- |
| `pnpm dev`     | Start the development server    |
| `pnpm check`   | Run Astro and TypeScript checks |
| `pnpm build`   | Build the static site           |
| `pnpm preview` | Preview the production build    |
| `pnpm test`    | Run Playwright tests            |
| `pnpm cv`      | Generate the CV PDF for review  |

Install Chromium before running the tests or generating the CV:

```bash
pnpm exec playwright install chromium
```

## Deployment

Hosted on GitHub Pages with a custom domain and manual deployment through GitHub Actions.

## Licence

Original content, photography and visual design are protected. Third-party assets retain their respective licences.

- [Fonts](public/fonts/LICENSES.md)
- [Icons](src/assets/icons/LICENSES.md)
