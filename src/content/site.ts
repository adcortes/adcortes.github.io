import { email, github, linkedin } from "./profile";
import type { Link } from "./types";
import type {
  AppearanceDefaults,
  AppearanceLabels,
  FooterContent,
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
};

/* The full stop is a separate field because it is the one coloured glyph in
   the wordmark, and the only part a component styles differently. */
export const wordmark: Wordmark = {
  text: "adcortes",
  dot: ".",
  label: "adcortes, back to top",
};

export const ui: UiLabels = {
  nav: "Primary",
  menuOpen: "Menu",
  menuClose: "Close menu",
  masthead: "Introduction",
  newTab: "(opens in a new tab)",
};

/*
 * Appearance controls (handoff §2.14–2.16). Every accessible name is quoted
 * from the handoff.
 *
 * The palette option ids are the stored and applied values, so they are the
 * same two strings the appearance script validates against — "earth" and
 * "warm". Their labels are the palette names as the design writes them.
 *
 * No EN/ES entry: the language control is not built while there is one
 * language. See docs/design/handoff-status.md.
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
    title: "Colour palette",
    legend: "Choose a colour palette",
    close: "Close colour palette",
    hint: "Light / dark is set in the header.",
    options: [
      { id: "earth", label: "Earth" },
      { id: "warm", label: "Warm Editorial" },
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
 * The note states design intent, not conformance — handoff §4 still has to be
 * validated in production before anything stronger is said. The accessibility
 * statement page does not exist yet and is not linked.
 *
 * The byline links to this site's own repository; the profile link on the
 * right goes to her GitHub account. Two destinations, deliberately.
 *
 * `social` is rendered icon-only, the one approved exception to pairing every
 * icon with visible text. The brand marks arrive in Phase 3; until then the
 * labels show, and they are the accessible name either way.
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
  accessibility: {
    statement: "Designed to meet WCAG 2.2 AA.",
    barrier: {
      lead: "Found a barrier?",
      link: { ...email, label: "Let me know" },
      tail: ".",
    },
  },
  social: [linkedin, github],
};
