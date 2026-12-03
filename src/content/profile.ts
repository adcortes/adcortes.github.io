import type { Link, Masthead, Profile } from "./types";

/*
 * Shared link set. The masthead and contact section render the same
 * destinations rather than keeping two lists that can drift.
 *
 * The CV has no `href`: the real PDF does not exist yet, so the element
 * renders non-interactive rather than as a link leading nowhere. Supplying
 * `href` here is the only change needed when the PDF lands.
 */
export const email: Link = { id: "email", label: "Email", href: "mailto:hello@adcortes.com" };
export const linkedin: Link = {
  id: "linkedin",
  label: "LinkedIn",
  href: "https://www.linkedin.com/in/adcortes/",
  external: true,
};
export const github: Link = {
  id: "github",
  label: "GitHub",
  href: "https://github.com/adcortes",
  external: true,
};

/** Masthead: Download CV, LinkedIn, GitHub. */
export const actions: Link[] = [
  { label: "Download CV", provisional: true },
  linkedin,
  github,
];

/** Contact: Email, LinkedIn, GitHub — no CV. */
export const contactLinks: Link[] = [email, linkedin, github];

export const masthead: Masthead = {
  /* "Cortes" is set in italic and in the accent colour — one of only two
     places on the page where type carries colour. */
  name: { lead: "Adriana", accent: "Cortes" },
  role: "UX Engineer · UI Developer",
  location: "Barcelona, Spain",
  /* The heading beside the photograph already names her, so the alt text
     describes what the photograph shows rather than repeating the name. */
  portraitAlt: "Adriana Cortes, smiling, outdoors",
  lead: "I work at the intersection of design and frontend development, with a focus on usability, accessibility and interface quality.",
  intro:
    "I enjoy turning ideas into well-crafted digital experiences, working closely with designers and developers, and finding simple solutions that work for both users and teams.",
  actions,
};

/*
 * Career path, then current focus, then what sits outside work — one
 * continuous profile rather than a separate Personal section.
 *
 * The statement and the "At a glance" items restate the prose beside them in
 * a shorter form; they add no facts the paragraphs do not already carry.
 */
export const profile: Profile = {
  label: "Profile",
  glanceLabel: "At a glance",
  statement: {
    lead: "Designing and building interfaces that work for both",
    accent: "users and teams.",
  },
  paragraphs: [
    "I started my career as a graphic designer in Rio de Janeiro, where I was introduced to usability and human–computer interaction. That curiosity led me into frontend development, where I found a natural connection between design and technology.",
    "Over the years, I've worked across agency projects and digital products, contributing to everything from wireframes and interface design to reusable components and design systems.",
    "My professional focus is on web accessibility and design systems, with a growing interest in frontend architecture and developer experience. Beyond work, I'm particularly interested in permaculture principles, gardening, hiking and the relationship between people and nature.",
  ],
  glance: [
    { label: "Based in", value: ["Barcelona, Spain"] },
    { label: "Focus", value: ["Web accessibility", "Design systems"] },
    { label: "Beyond work", value: ["Permaculture · Gardening · Hiking"] },
  ],
};
