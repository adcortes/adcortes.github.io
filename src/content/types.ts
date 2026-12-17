/*
 * Content shapes.
 *
 * Every visible string on the site lives in this directory, never inlined in
 * markup. Two reasons: a copy edit is a one-file change reviewable on its own,
 * and adding a second language later means a sibling directory rather than a
 * rewrite of every component.
 *
 * Nothing here is invented to fill a factual gap: a gap stays a gap, and the
 * field stays absent or `provisional`.
 *
 * Each field maps to one visual role, so a component reads a field instead of
 * splitting or joining strings at render time. Accessible names for
 * interactive controls live alongside the controls themselves.
 */

/** A labelled destination. `href` is absent while a destination does not exist. */
export interface Link {
  label: string;
  /**
   * Stable identifier for a link a component needs to recognise — pairing an
   * icon with it, for instance. Names the destination, never the glyph: the
   * icon registry stays a presentation concern.
   */
  id?: string;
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
  /**
   * Saves the destination instead of navigating to it. Same-origin only — the
   * attribute is ignored cross-origin, so a link that leaves this site would
   * silently navigate instead.
   */
  download?: boolean;
}

/**
 * Copy carrying inline markup, rendered with `set:html` rather than escaped.
 * Only `<strong>` and `<em>` belong here: a block element or a `style`
 * attribute would break the component's layout or be dropped by the CSP.
 *
 * Safe only because every string so typed is authored in this directory. A
 * value from anywhere else must not be given this type.
 */
export type RichText = string;

/**
 * Two words, the second one accented. The design uses coloured type in exactly
 * two places — the name and the closing fragment of the Profile statement —
 * so this is two fields rather than a general rich-text model.
 */
export interface AccentedText {
  lead: string;
  accent: string;
}

/** The letters, the coloured full stop and the link's accessible names. */
export interface Wordmark {
  text: string;
  dot: string;
  /** In the home page's header, where the wordmark returns to the top. */
  label: string;
  /** On the standalone pages, where it leaves for the home page instead. */
  homeLabel: string;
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
  paragraphs: RichText[];
  /** Accessible name of the "At a glance" card. */
  glanceLabel: string;
  /** The "At a glance" card: short facts drawn from the prose beside it. */
  glance: GlanceItem[];
}

export type ArtworkId = "airline" | "kosmos" | "email-foundry";

/**
 * A conceptual illustration drawn in HTML and CSS, never a screenshot. The
 * figure carries `role="img"` and `label` as its accessible name; the shapes
 * inside it are hidden from assistive technology.
 *
 * The few words drawn inside an illustration are visible copy like any other,
 * so they live here rather than in the component. Each illustration carries
 * its own, which is why this is a union and not one shape with optional
 * fields: the airline pass has a route, the schedule has days and times, and
 * the email frame has no text at all.
 */
interface ArtworkBase {
  id: ArtworkId;
  label: string;
}

export interface AirlineArtwork extends ArtworkBase {
  id: "airline";
  /** Departure and arrival airport codes, shown on the pass. */
  route: { from: string; to: string };
  /** The fare on the stub, formatted as it is displayed. */
  price: string;
}

export interface KosmosArtwork extends ArtworkBase {
  id: "kosmos";
  /** Five weekday initials. The third is drawn as the selected day. */
  days: string[];
  /** One time per appointment row, formatted as it is displayed. */
  times: string[];
}

export interface EmailFoundryArtwork extends ArtworkBase {
  id: "email-foundry";
}

export type Artwork = AirlineArtwork | KosmosArtwork | EmailFoundryArtwork;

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
  /** Headings for the two tag rows, which repeat on every project. */
  tagLabels: { stack: string; practices: string };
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
  /** Accessible names for the two lists, which carry no visible heading. */
  rolesLabel: string;
  timelineLabel: string;
}

export interface ContactSection {
  label: string;
  /** Set larger than the line below it. */
  lead: string;
  note: string;
  links: Link[];
}

/**
 * The footer's accessibility block: the statement page, then the invitation to
 * report a barrier. No conformance claim is made here or on the page it links
 * to — the statement says what was built and what was checked, nothing more.
 * `tail` carries the sentence's closing punctuation, so no copy is inlined in
 * markup around the link.
 */
export interface AccessibilityNote {
  statementLink: Link;
  barrier: {
    lead: string;
    link: Link;
    tail: string;
  };
}

export interface FooterContent {
  accessibility: AccessibilityNote;
  /** The privacy statement, beside the accessibility one. */
  privacyLink: Link;
  copyright: string;
  /** "Designed & built by" — the credit, then the link that completes it. */
  byline: string;
  bylineLink: Link;
  /**
   * Profile links, rendered icon-only — the one exception to the rule that
   * every icon sits beside visible text. Each one's accessible name is its
   * label.
   */
  social: Link[];
}

export interface SiteMeta {
  /** Drives <html lang>. One value, so a second locale is a config change. */
  lang: string;
  title: string;
  description: string;
  skipLinkLabel: string;
  /** Names the site in a shared link's preview card. */
  siteName: string;
  /** Alternative text for the Open Graph card in public/og-card.png. */
  shareImageAlt: string;
}

/**
 * Cloudflare Web Analytics. `beaconToken` is the value from the dashboard's JS
 * snippet: it identifies the site, not the visitor, and is public by design —
 * it ships in every page it measures.
 */
export interface Analytics {
  beaconToken: string;
}

/** One choice in the palette selector. `id` is the value stored and applied. */
export interface PaletteOption {
  id: string;
  label: string;
}

/**
 * What the page looks like before anyone has chosen anything: the values the
 * server renders onto `<html>`, the state the controls start in, and what the
 * appearance script falls back to when nothing is stored. The one place any of
 * the three is written down.
 *
 * `palette` is a `PaletteOption.id`. `textSize` is a multiplier written exactly
 * as the control stores it — "1", never "1.0". Neither can be a TypeScript
 * union: the ids live in the labels object below and the steps live in
 * src/scripts/appearance.js, which this build does not type-check.
 * tests/appearance.spec.ts checks both against what actually ships.
 */
export interface AppearanceDefaults {
  palette: string;
  mode: "light" | "dark";
  textSize: string;
}

/**
 * The appearance controls' copy. Mostly accessible names, which are visible
 * copy by this project's rules.
 *
 * Two strings are templates carrying `{value}`: the appearance script fills
 * them at runtime, reading them from `data-` attributes the components write,
 * so no label is ever duplicated in JavaScript.
 */
export interface AppearanceLabels {
  /** Group name for the segmented text-size control. Visible inside the menu. */
  textSize: string;
  textSmaller: string;
  textLarger: string;
  /** Template · "Reset text size (currently {value})". */
  textReset: string;
  /** Template · the polite announcement, "Text size {value}". */
  textAnnouncement: string;
  /** The light/dark button. Its pressed state says which mode is active. */
  mode: string;
  palette: {
    /** Template · "Colour palette: {value}", the floating button's name. */
    toggle: string;
    /** Names the group of options. Not visible. */
    group: string;
    options: PaletteOption[];
  };
  /** The floating control's accessible name: it carries no visible text. */
  backToTop: string;
}

/*
 * The standalone pages. Each carries its own document title and description,
 * because BaseLayout's defaults describe the home page.
 */

export interface PageMeta {
  title: string;
  description: string;
}

/** The 404 page. `code` is the status, drawn as a label above the heading. */
export interface NotFoundPage extends PageMeta {
  code: string;
  heading: string;
  body: string;
  home: Link;
}

/**
 * A paragraph carrying one inline link. Split into the copy either side of it
 * rather than held as markup, so the link renders through Link.astro and keeps
 * the external-tab treatment every other link on the site gets.
 */
export interface LinkedParagraph {
  lead: string;
  link: Link;
  tail: string;
}

/** One block of a statement page: a heading, then prose or a list. */
export interface StatementBlock {
  heading: string;
  /** Rendered first, above `paragraphs`. */
  linked?: LinkedParagraph;
  paragraphs?: string[];
  items?: string[];
}

/**
 * A statement page: the accessibility statement and the privacy statement.
 * Both read as the same document — intro, blocks, a way to get in touch, and
 * the date it was last gone through — so both render through Statement.astro.
 * Neither claims anything that is not checkable against the shipped site.
 *
 * `reviewed` is the date of the last pass, not a certification date.
 */
export interface StatementPage extends PageMeta {
  heading: string;
  /** Above the heading: the only way back from this page besides the wordmark. */
  back: Link;
  intro: string;
  blocks: StatementBlock[];
  feedback: {
    heading: string;
    lead: string;
    link: Link;
    tail: string;
  };
  reviewed: string;
}


/** The opening block of a project page. */
export interface ProjectIntroContent {
  back: Link;
  context: string;
  title: string;
  lead: string;
}

export interface EmailVersion {
  id: string;
  name: string;
  /**
   * Standalone render per email colour mode, as a site-root path under
   * public/. The portfolio build never reads the Email Foundry repository; a
   * file that is not committed yet renders as the placeholder instead.
   */
  sources: { light: string; dark: string };
}

export interface EmailExample {
  id: string;
  title: string;
  description: string;
  /** Qualifies this example alone, so it travels with it rather than with the page. */
  note?: string;
  /** Kept out of the visitor-facing choices until its copy and renders land. */
  draft?: boolean;
  /** The first entry is the default selection. */
  versions: EmailVersion[];
}

export interface EmailIndustry {
  id: string;
  label: string;
  examples: EmailExample[];
}

/** `{…}` templates are filled where they are rendered, so a second language
    can reorder them. */
export interface EmailShowcaseLabels {
  /** Names the section when the selector presents the example names instead. */
  examplesHeading: string;
  exampleLegend: string;
  versionLegend: string;
  widthLegend: string;
  widthDesktop: string;
  widthMobile: string;
  modeLegend: string;
  modeLight: string;
  modeDark: string;
  previewLabel: string;
  previewLink: string;
  /** Template · "of {version}". */
  previewLinkContext: string;
  /** Template · names the iframe for assistive technology. */
  frameTitle: string;
  placeholder: string;
  /**
   * Template · the one live announcement. Switching example also changes the
   * version, which no native control announces.
   */
  exampleStatus: string;
}

/** The version default is not here: it is each example's first entry. */
export interface EmailShowcaseDefaults {
  width: "desktop" | "mobile";
  mode: "light" | "dark";
}

export interface ExplanationCard {
  title: string;
  text: string;
}

export interface EmailFoundryPage extends PageMeta {
  intro: ProjectIntroContent;
  showcase: {
    labels: EmailShowcaseLabels;
    defaults: EmailShowcaseDefaults;
    industries: EmailIndustry[];
  };
  explanation: {
    heading: string;
    lead: string;
    cards: ExplanationCard[];
  };
}
