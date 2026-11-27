/*
 * Content shapes.
 *
 * Every visible string on the site lives in this directory, never inlined in
 * markup. Two reasons: a copy edit is a one-file change reviewable on its own,
 * and adding a second language later means a sibling directory rather than a
 * rewrite of every component.
 *
 * `provisional` marks content that is a stand-in for something not yet
 * decided or supplied. The explorations render it visibly flagged so a
 * placeholder is never mistaken for approved copy. Nothing here is invented
 * to fill a factual gap — a gap stays a documented gap.
 */

/** A labelled destination. `href` is absent while a destination does not exist. */
export interface Link {
  label: string;
  /** Omitted for a provisional link: the element renders non-interactive. */
  href?: string;
  /** Opens in a new tab. Set only for destinations off this site. */
  external?: boolean;
  /** Flagged in the explorations as a stand-in. */
  provisional?: boolean;
}

export interface Portrait {
  src: string;
  /** Describes the person, not the crop. Empty only if purely decorative. */
  alt: string;
  width: number;
  height: number;
  provisional?: boolean;
}

export interface Masthead {
  name: string;
  /** The job title as it would appear on a contract. */
  role: string;
  location: string;
  /** Short. Two sentences at most — the Profile carries the rest. */
  intro: string[];
  portrait: Portrait;
  links: Link[];
}

export interface Profile {
  label: string;
  paragraphs: string[];
}

/*
 * A project's visual. The artwork round ships `artwork`; until then
 * `placeholder` reserves the space at the intended aspect ratio so the
 * composition is real. `image` exists for the cases where a screenshot adds
 * context a drawing cannot.
 */
export type ProjectVisual =
  | { kind: "placeholder"; note: string; ratio: string }
  | { kind: "artwork"; id: string; caption: string }
  | {
      kind: "image";
      src: string;
      alt: string;
      width: number;
      height: number;
      caption?: string;
    };

/*
 * Scannable rather than narrative: what the product is in one short
 * paragraph, then specific contributions, then the tools. A reader skimming
 * the bullets should still come away with the substance.
 */
export interface Project {
  id: string;
  /** Organisation, or independent status. Shown above the title. */
  context: string;
  title: string;
  /** Where it stands today, when that is load-bearing. e.g. "In development". */
  status?: string;
  /** One short paragraph: what the product is. Roughly 40–60 words. */
  summary: string;
  /** Specifics early, no padding. */
  contributions: string[];
  /** Tools, one line. Omitted when it would add nothing. */
  stack?: string;
  /** Practices and disciplines, one line, below the stack. */
  practices?: string;
  /** A closing line after stack/practices, for context that doesn't fit the summary. */
  postscript?: string;
  visual?: ProjectVisual;
  link?: Link;
  provisionalNote?: string;
}

/*
 * Earlier work sits inside Selected work as a compact subsection: a
 * lightweight two-column grid, secondary to the three main entries. No
 * images, no tags, no decoration.
 */
export interface EarlierProject {
  name: string;
  /** One sentence. */
  description: string;
  role: string;
  link?: Link;
  provisionalNote?: string;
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
 * One Experience entry carries every role held at the same organisation, so a
 * progression reads as one thing. Detail tapers deliberately: the current
 * role earns the most bullets, earlier ones fewer.
 */
export interface ExperienceRole {
  title: string;
  period: string;
  /** A short prose paragraph, for a role that reads as narrative rather than a list. */
  summary?: string;
  /** Specifics, most recent or most significant first. */
  bullets?: string[];
}

export interface ExperienceEntry {
  organisation: string;
  /** Spans all roles below. Omitted when a single role carries its own. */
  period?: string;
  location?: string;
  /** Short prose introducing the entry before its roles, e.g. explaining an acquisition. */
  intro?: string;
  roles: ExperienceRole[];
  provisionalNote?: string;
}

export interface ExperienceSection {
  label: string;
  entries: ExperienceEntry[];
  provisionalNote?: string;
}

export interface ContactSection {
  label: string;
  paragraphs: string[];
  links: Link[];
}

export interface FooterContent {
  accessibility: string;
  builtWith: string;
  copyright: string;
}

export interface SiteMeta {
  /** Drives <html lang>. One value, so a second locale is a config change. */
  lang: string;
  title: string;
  description: string;
  skipLinkLabel: string;
}
