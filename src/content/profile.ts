import type { Link, Masthead, Profile } from "./types";

/*
 * Shared link set. The masthead and contact section render the same
 * destinations rather than keeping two lists that can drift.
 *
 * The CV has no `href`: the real PDF does not exist yet, so the element
 * renders non-interactive rather than as a link leading nowhere. Supplying
 * `href` here is the only change needed when the PDF lands.
 */
const linkedin: Link = { label: "LinkedIn", href: "https://www.linkedin.com/in/adcortes/", external: true };
const github: Link = { label: "GitHub", href: "https://github.com/adcortes", external: true };

/** Masthead: Download CV, LinkedIn, GitHub. */
export const links: Link[] = [
  { label: "Download CV", provisional: true },
  linkedin,
  github,
];

/** Contact: Email, LinkedIn, GitHub — no CV. */
export const contactLinks: Link[] = [
  { label: "Email", href: "mailto:hello@adcortes.com" },
  linkedin,
  github,
];

export const masthead: Masthead = {
  name: "Adriana Cortes",
  role: "UX Engineer · UI Developer",
  location: "Barcelona, Spain",
  intro: [
    "I work at the intersection of design and frontend development, with a focus on usability, accessibility and interface quality.",
    "I enjoy turning ideas into well-crafted digital experiences, working closely with designers and developers, and finding simple solutions that work for both users and teams.",
  ],
  portrait: {
    /* Placeholder at the final circular crop. Replaced by a real photograph. */
    src: "/images/portrait-placeholder.svg",
    alt: "Adriana Cortes",
    width: 320,
    height: 320,
    provisional: true,
  },
  links,
};

/*
 * Career path, then current focus, then what sits outside work — one
 * continuous profile rather than a separate Personal section.
 */
export const profile: Profile = {
  label: "Profile",
  paragraphs: [
    "I started my career as a graphic designer in Rio de Janeiro, where I was introduced to usability and human–computer interaction. That curiosity led me into frontend development, where I found a natural connection between design and technology.",
    "Over the years, I've worked across agency projects and digital products, contributing to everything from wireframes and interface design to reusable components and design systems.",
    "My professional focus is on web accessibility and design systems, with a growing interest in frontend architecture and developer experience. Beyond work, I'm particularly interested in permaculture principles, gardening, hiking and the relationship between people and nature.",
  ],
};
