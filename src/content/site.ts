import type { FooterContent, NavItem, SiteMeta, UiLabels, Wordmark } from "./types";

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
 * The accessibility statement has no `href` yet: the page does not exist, so
 * the link renders non-interactive rather than leading nowhere. No conformance
 * claim is made anywhere on the site until accessibility has been validated.
 */
export const footer: FooterContent = {
  accessibility: { label: "Accessibility", provisional: true },
  copyright: "© 2026 Adriana Cortes",
  backToTop: "Back to top",
};
