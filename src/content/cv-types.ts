/*
 * CV content shapes. A sibling of types.ts rather than an addition to it, so
 * the portfolio's content types are untouched by work on the CV. `Link` is
 * the one thing shared: a destination that does not exist yet behaves here
 * exactly as it does on the site.
 */
import type { Link } from "./types";

export interface CvHeader {
  name: { lead: string; accent: string };
  title: string;
  /** Three terms employers use for this work, narrowing the title above. */
  qualifier: string;
  location: string;
  /** Email first: the one destination a reader is most likely to act on. */
  links: Link[];
}

/** One labelled line. Items are rendered as a single comma-separated run. */
export interface CvCompetency {
  label: string;
  items: string[];
}

/** A bullet whose opening names the organisations or clients it covers. */
export interface CvLedBullet {
  lead: string;
  text: string;
}

export interface CvRole {
  organisation: string;
  /** The title as it was held. Never abbreviated: parsers want it in full. */
  title: string;
  location?: string;
  period: string;
  /** A factual qualifier on the arrangement, e.g. "part-time, alongside Bryte". */
  arrangement?: string;
  /** Short prose, where the entry needs framing before its bullets. */
  intro?: string;
  /** Either plain bullets or led bullets, as the entry reads. Not both. */
  bullets?: string[];
  ledBullets?: CvLedBullet[];
}

export interface CvEducationEntry {
  qualification: string;
  institution: string;
  period: string;
}

/** Conventional section titles, kept boring on purpose: parsers key off them. */
export interface CvLabels {
  summary: string;
  competencies: string;
  experience: string;
  education: string;
  languages: string;
}

export interface CvContent {
  /** Drives <html lang>, the document <title> and the PDF file name. */
  meta: { lang: string; documentTitle: string; fileName: string };
  header: CvHeader;
  labels: CvLabels;
  summary: string[];
  competencies: CvCompetency[];
  /** Reverse chronological. */
  experience: CvRole[];
  education: CvEducationEntry[];
  /** Proficiencies as recorded on the LinkedIn profile. */
  languages: string[];
}
