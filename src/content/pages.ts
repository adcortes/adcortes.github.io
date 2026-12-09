import { email } from "./profile";
import type { NotFoundPage, StatementPage } from "./types";

/*
 * Copy for the pages outside the single-page document.
 *
 * The accessibility statement claims conformance with nothing: WCAG 2.2 AA is
 * named as the target, and the gaps are named too. Anything added here has to
 * be true of the shipped site.
 *
 * The privacy statement carries the same burden, against two sources: what
 * Cloudflare documents its beacon recording, and what src/scripts/appearance.js
 * actually writes to localStorage. A change to either is a change here.
 */

export const notFound: NotFoundPage = {
  title: "Page not found — Adriana Cortes",
  description: "That page does not exist on adcortes.com.",
  code: "404",
  heading: "This page doesn't exist",
  body: "The address may be mistyped, or the page may have moved.",
  home: { label: "Back to the home page", href: "/" },
};

export const accessibility: StatementPage = {
  title: "Accessibility — Adriana Cortes",
  description:
    "How this site was built for keyboard, screen-reader and magnified use, what has been tested, and what has not.",
  heading: "Accessibility",
  back: { label: "Back to home", href: "/" },
  intro:
    "I build interfaces for a living and accessibility is part of that work, so it would be odd to skip it on my own site. Here is what is in place, what I have checked, and what I have not.",
  blocks: [
    {
      heading: "What is in place",
      items: [
        "Semantic HTML: landmarks, one h1, no skipped heading levels, real lists and real links.",
        "Everything is reachable with a keyboard. A skip link jumps past the header, and every focused control shows a 2px outline.",
        "The layout reflows down to 320px wide without horizontal scrolling.",
        "Text can be enlarged to 138%, alongside a light and dark mode and two colour palettes. The controls are on every page and your choice is remembered in this browser.",
        "Nothing moves if your system asks for reduced motion.",
        "Illustrations are described in a single label and carry nothing the surrounding text does not already say.",
        "Links that open in a new tab say so. A link with nowhere to go yet is not rendered as a link at all.",
      ],
    },
    {
      heading: "What I have checked",
      paragraphs: [
        "An automated test suite checks: document structure, horizontal overflow at six viewport widths and two text sizes, and the colour contrast of each text pair in all four palette and mode combinations.",
        "I have manually tested keyboard navigation, heading order and landmarks, screen reader navigation using VoiceOver on macOS, and functionality with JavaScript disabled.",
      ],
    },
    {
      heading: "What I have not checked",
      paragraphs: [
        "I have not tested the site across different screen readers, operating systems or with other users. WCAG 2.2 AA is the target I built against, not a conformance claim I can make.",
        "The CV downloads as a tagged PDF with its document language set, but I have not tested that document with assistive technology.",
      ],
    },
  ],
  feedback: {
    heading: "If something gets in your way",
    lead: "Tell me what happened and what you were using —",
    link: { ...email, label: "hello@adcortes.com" },
    tail: ". I read every message and I would rather know.",
  },
  reviewed: "Last reviewed December 2026",
};

export const privacy: StatementPage = {
  title: "Privacy — Adriana Cortes",
  description:
    "The analytics this site uses, the preferences your browser keeps, and the third parties involved.",
  heading: "Privacy",
  back: { label: "Back to home", href: "/" },
  intro: "This website does not use advertising, user accounts or contact forms.",
  blocks: [
    {
      heading: "Website analytics",
      /* Split around the link so it renders through Link.astro and gets the ↗
         and the hidden "(opens in a new tab)" like every other external link. */
      linked: {
        lead: "I use",
        link: {
          label: "Cloudflare Web Analytics",
          href: "https://www.cloudflare.com/web-analytics/",
          external: true,
        },
        tail: " to understand website traffic and performance.",
      },
      paragraphs: [
        "Analytics include page views, referring websites, countries, device types, browsers and performance metrics.",
        "Cloudflare Web Analytics does not use tracking cookies or browser fingerprinting to identify visitors.",
      ],
    },
    {
      heading: "Appearance preferences",
      paragraphs: [
        "Your colour palette, light or dark mode, and text size preferences are saved locally in your browser.",
        "These preferences are not sent to any server and can be removed by clearing your browser's site data.",
      ],
    },
    {
      heading: "Third-party services",
      paragraphs: ["Cloudflare provides website analytics, and GitHub Pages hosts this website."],
    },
  ],
  feedback: {
    heading: "Contact",
    lead: "For privacy-related questions, email",
    link: { ...email, label: "hello@adcortes.com" },
    tail: ".",
  },
  reviewed: "Last reviewed: December 2026",
};
