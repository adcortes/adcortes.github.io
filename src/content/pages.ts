import { email } from "./profile";
import type { AccessibilityPage, NotFoundPage } from "./types";

/*
 * Copy for the two pages outside the single-page document.
 *
 * The statement claims conformance with nothing: WCAG 2.2 AA is named as the
 * target, and the gaps are named too. Anything added here has to be true of
 * the shipped site.
 */

export const notFound: NotFoundPage = {
  title: "Page not found — Adriana Cortes",
  description: "That page does not exist on adcortes.com.",
  code: "404",
  heading: "This page doesn't exist",
  body: "The address may be mistyped, or the page may have moved. Everything on this site lives on one page.",
  home: { label: "Back to the home page", href: "/" },
};

export const accessibility: AccessibilityPage = {
  title: "Accessibility — Adriana Cortes",
  description:
    "How this site was built for keyboard, screen-reader and magnified use, what has been tested, and what has not.",
  heading: "Accessibility",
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
        "An automated suite runs on every build: document structure, horizontal overflow at six viewport widths and two text sizes, and the colour contrast of each text pair in all four palette and mode combinations.",
        "By hand, I have gone through the page with the keyboard only, read the heading order and landmarks, and confirmed it works with JavaScript switched off.",
      ],
    },
    {
      heading: "What I have not checked",
      paragraphs: [
        "I have not tested the site with screen readers across platforms, and nobody else has tested it for me. WCAG 2.2 AA is the target I built against, not a conformance claim I can make.",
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
