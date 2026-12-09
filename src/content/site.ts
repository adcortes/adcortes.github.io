import { email, github, linkedin } from "./profile";
import type {
  Analytics,
  AppearanceDefaults,
  AppearanceLabels,
  FooterContent,
  Link,
  NavItem,
  SiteMeta,
  UiLabels,
  Wordmark,
} from "./types";

/*
 * `lang` drives <html lang>. It is a single value so that adding Spanish,
 * Catalan or Portuguese later is a configuration change plus a sibling content
 * directory, not an edit to every component.
 */
export const meta: SiteMeta = {
  lang: "en",
  title: "Adriana Cortes — UX Engineer · UI Developer",
  description:
    "Adriana Cortes works at the intersection of design and frontend development, with a focus on usability, accessibility and interface quality. Based in Barcelona.",
  skipLinkLabel: "Skip to content",
  siteName: "Adriana Cortes",
  shareImageAlt: "adcortes. — Adriana Cortes, UX Engineer · UI Developer",
};

/*
 * The publication switch. BaseLayout turns it into each page's `noindex`. The
 * 404 opts out of it and stays unindexable either way.
 */
export const published = true;

/*
 * Cloudflare Web Analytics, from the dashboard's JS snippet. Not a secret: it
 * is readable in the HTML of every page it measures, so it is configuration
 * rather than an environment variable the Pages workflow would have to carry.
 *
 * BaseLayout renders the beacon only in the deploying build, so neither local
 * browsing nor the test suite is counted. See src/layouts/BaseLayout.astro.
 */
export const analytics: Analytics = {
  beaconToken: "346f92e70e5940fdb8364c403af190db",
};

/* The full stop is a separate field because it is the one coloured glyph in
   the wordmark, and the only part a component styles differently. */
export const wordmark: Wordmark = {
  text: "adcortes",
  dot: ".",
  label: "adcortes, back to top",
  homeLabel: "adcortes, back to the home page",
};

export const ui: UiLabels = {
  nav: "Primary",
  menuOpen: "Menu",
  menuClose: "Close menu",
  masthead: "Introduction",
  newTab: "(opens in a new tab)",
};

/*
 * Appearance controls.
 *
 * The palette option ids are the stored and applied values, so they are the
 * same two strings the appearance script validates against — "earth" and
 * "warm".
 *
 * No EN/ES entry: the language control is not built while there is one
 * language.
 */
export const appearance: AppearanceLabels = {
  textSize: "Text size",
  textSmaller: "Decrease text size",
  textLarger: "Increase text size",
  textReset: "Reset text size (currently {value})",
  textAnnouncement: "Text size {value}",
  mode: "Dark mode",
  palette: {
    toggle: "Colour palette: {value}",
    group: "Colour palette",
    options: [
      { id: "earth", label: "Earth" },
      { id: "warm", label: "Warm" },
    ],
  },
  backToTop: "Back to top",
};

/*
 * THE APPEARANCE DEFAULTS. Changing any of these three changes the attributes
 * the server renders, the state the controls start in and what the appearance
 * script restores when nothing is stored. Nothing else needs editing.
 *
 * `palette` must be one of `appearance.palette.options[].id` and `textSize`
 * one of the steps in src/scripts/appearance.js — neither list is reachable
 * from TypeScript, so tests/appearance.spec.ts asserts both.
 *
 * ONE VALUE THIS DOES NOT REACH: `--ts` in foundations.css. A stylesheet
 * cannot read this file without build-time templating, and a `style`
 * attribute would be dropped by the Content Security Policy, so the no-script
 * path renders unscaled whatever is configured here. That is a difference
 * between the baseline and the enhanced page rather than a second copy of
 * this value: foundations.css says "no scaling", not "the default is 1", and
 * it stays correct when this changes. See the note beside it.
 */
export const appearanceDefaults: AppearanceDefaults = {
  palette: "earth",
  mode: "light",
  textSize: "1",
};

/*
 * In-page navigation. "Work" is deliberately shorter than the section heading
 * it points at ("Selected Work") — the nav is a label, the heading is a title.
 */
export const nav: NavItem[] = [
  { label: "Profile", href: "#profile" },
  { label: "Work", href: "#work" },
  { label: "Experience", href: "#experience" },
  { label: "Contact", href: "#contact" },
];

/*
 * Footer. Three groups: the credit, the accessibility note, the profile links.
 *
 * The note links the accessibility statement rather than summarising it: a
 * conformance claim in a footer line cannot carry the qualifications the
 * statement itself makes.
 *
 * The byline links to this site's own repository; the profile link on the
 * right goes to the GitHub account. Two destinations, deliberately.
 *
 * `social` is rendered icon-only — the one exception to pairing every icon
 * with visible text. The label remains the accessible name.
 */
const repository: Link = {
  label: "GitHub",
  href: "https://github.com/adcortes/adcortes.github.io",
  context: "this site's repository",
  external: true,
};

export const footer: FooterContent = {
  copyright: "© 2026 Adriana Cortes",
  byline: "Designed & built by adcortes",
  bylineLink: repository,
  privacyLink: { label: "Privacy", href: "/privacy" },
  accessibility: {
    statementLink: { label: "Accessibility statement", href: "/accessibility" },
    barrier: {
      lead: "Found a barrier?",
      link: { ...email, label: "Let me know" },
      tail: ".",
    },
  },
  social: [linkedin, github],
};
