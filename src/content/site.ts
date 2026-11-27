import type { FooterContent, SiteMeta } from "./types";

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

export const footer: FooterContent = {
  accessibility: "Built to meet WCAG 2.2 AA. If you hit a barrier, please tell me.",
  builtWith: "Astro, hand-written CSS, no trackers.",
  copyright: "© 2026 Adriana Cortes",
};
