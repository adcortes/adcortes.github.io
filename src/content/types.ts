/*
 * Content shapes.
 *
 * Every visible string on the site lives in this directory, never inlined in
 * markup. Two reasons: a copy edit is a one-file change reviewable on its own,
 * and adding a second language later means a sibling directory rather than a
 * rewrite of every component.
 *
 * Nothing here is invented to fill a factual gap — a gap stays a documented
 * gap, recorded in docs/design/references/content-decisions.md.
 *
 * These shapes follow what the approved design renders, so a component reads
 * one field per visual role instead of splitting or joining strings at render
 * time. Accessible names for interactive controls are added alongside the
 * controls themselves, not ahead of them.
 */

/** A labelled destination. `href` is absent while a destination does not exist. */
export interface Link {
  label: string;
  /** Omitted while no destination exists: the element renders non-interactive. */
  href?: string;
  /** Opens in a new tab. Set only for destinations off this site. */
  external?: boolean;
  /**
   * Visually hidden text appended to the label, so links that repeat across
   * projects ("Live project", "GitHub") are distinguishable out of context.
   */
  context?: string;
  /** A destination that is intended to exist but does not yet. */
  provisional?: boolean;
}

/**
 * Two words, the second one accented. The design uses coloured type in exactly
 * two places — the name and the closing fragment of the Profile statement —
 * so this is two fields rather than a general rich-text model.
 */
export interface AccentedText {
  lead: string;
  accent: string;
}

/** The letters, the coloured full stop and the link's accessible name. */
export interface Wordmark {
  text: string;
  dot: string;
  label: string;
}

/** Accessible names for landmarks and controls that carry no visible text. */
export interface UiLabels {
  nav: string;
  menuOpen: string;
  menuClose: string;
  masthead: string;
  /** Appended, visually hidden, to every link that opens a new tab. */
  newTab: string;
}

export interface NavItem {
  label: string;
  /** An in-page fragment. The nav never leaves the site. */
  href: string;
}

export interface Masthead {
  name: AccentedText;
  /** The job title as it would appear on a contract. */
  role: string;
  location: string;
  /** Describes the person, not the crop. The image itself is imported by the component. */
  portraitAlt: string;
  /** The opening sentence, set larger than the paragraph that follows it. */
  lead: string;
  intro: string;
  /** Download CV, then the profile links. */
  actions: Link[];
}

export interface GlanceItem {
  label: string;
  /** One line per entry: the design breaks "Focus" across two lines. */
  value: string[];
}

export interface Profile {
  label: string;
  statement: AccentedText;
  paragraphs: string[];
  /** The "At a glance" card: short facts drawn from the prose beside it. */
  glance: GlanceItem[];
}

export type ArtworkId = "airline" | "kosmos" | "email-foundry";

/**
 * A conceptual illustration drawn in HTML and CSS, never a screenshot. The
 * figure carries `role="img"` and this label as its accessible name; the
 * shapes inside it are hidden from assistive technology.
 */
export interface Artwork {
  id: ArtworkId;
  label: string;
}

/*
 * Scannable rather than narrative: what the product is in one short
 * paragraph, then specific contributions, then the tools. A reader skimming
 * the bullets should still come away with the substance.
 */
export interface Project {
  id: string;
  /** Organisation, or independent status. Shown above the title. */
  context: string;
  /** Where it stands today, when that is load-bearing. e.g. "In development". */
  status?: string;
  title: string;
  /** Live deployment, repository. Omitted entirely when neither exists. */
  links?: Link[];
  /** One short paragraph: what the product is. Roughly 40–60 words. */
  summary: string;
  /** Specifics early, no padding. */
  contributions: string[];
  /** One tag per entry: the design renders these as individual chips. */
  stack?: string[];
  /** Practices and disciplines, rendered as outlined chips beside the stack. */
  practices?: string[];
  /** A closing line, for context that does not fit the summary. */
  note?: string;
  artwork: Artwork;
}

/*
 * Earlier work sits inside Selected Work as a compact panel: one sentence
 * each, a discipline line, and a link where the site still exists. No images,
 * no tags, secondary to the three entries above.
 */
export interface EarlierProject {
  name: string;
  /** One sentence. */
  description: string;
  discipline: string;
  link?: Link;
}

export interface WorkSection {
  label: string;
  projects: Project[];
  earlier: {
    label: string;
    items: EarlierProject[];
  };
}

/*
 * Experience has two renderings, so it has two shapes. The current
 * organisation gets a header, an intro and one card per role; everything
 * before it is a timeline of dates beside content. Collapsing both into one
 * shape would mean a component guessing which to draw.
 */
export interface CurrentRole {
  period: string;
  title: string;
  bullets: string[];
}

export interface CurrentExperience {
  organisation: string;
  period: string;
  /** Short prose introducing the entry, e.g. explaining an acquisition. */
  intro: string;
  /** Most recent first. Detail tapers: the current role earns the most bullets. */
  roles: CurrentRole[];
}

/** A paragraph whose lead names the organisations it covers. */
export interface TimelineParagraph {
  organisations?: string;
  text: string;
}

export interface TimelineEntry {
  period: string;
  title: string;
  /** The role held, set beside the title in a lighter weight. */
  role: string;
  /** Either bullets or paragraphs, depending on whether the entry reads as a list. */
  bullets?: string[];
  paragraphs?: TimelineParagraph[];
}

export interface ExperienceSection {
  label: string;
  current: CurrentExperience;
  timeline: TimelineEntry[];
}

export interface ContactSection {
  label: string;
  /** Set larger than the line below it. */
  lead: string;
  note: string;
  links: Link[];
}

export interface FooterContent {
  /**
   * No conformance claim is made here until accessibility has actually been
   * validated against WCAG 2.2 AA. The link stays non-interactive until the
   * statement exists.
   */
  accessibility: Link;
  copyright: string;
  backToTop: string;
}

export interface SiteMeta {
  /** Drives <html lang>. One value, so a second locale is a config change. */
  lang: string;
  title: string;
  description: string;
  skipLinkLabel: string;
}
