import type { ExperienceSection } from "./types";

/*
 * Newshore and FLYR are one entry with three roles, so the progression is
 * visible and the acquisition does not read as two unrelated jobs. Detail
 * tapers on purpose: the current role carries the most bullets, each earlier
 * one fewer. Currently employed at FLYR.
 *
 * Everything before it is a timeline. Bryte's two periods are stated as given,
 * on one line; what happened between them is not recorded and is not guessed.
 */
export const experience: ExperienceSection = {
  label: "Experience",
  rolesLabel: "Roles at Newshore / FLYR",
  timelineLabel: "Earlier roles",
  current: {
    organisation: "Newshore / FLYR",
    period: "May 2016 – Present",
    intro:
      "I joined Newshore as a freelance developer in 2016 and grew alongside the company as it evolved from a service provider into an airline technology product company, later becoming part of FLYR.",
    roles: [
      {
        period: "2023 – Present",
        title: "UI/UX Developer / UX Engineer — Avianca",
        bullets: [
          "Contributed to the modernisation of Avianca's web platform, transitioning from a shared platform to a standalone Angular SPA with a headless Umbraco CMS.",
          "Focused on UI refactoring, reusable components, responsive grid systems and CSS foundations, working closely with the technical lead.",
          "Helped define component properties, variants and configuration options in Umbraco, balancing editorial flexibility with design system consistency so the content team can build and maintain pages independently.",
          "Responsible for the frontend design system and its Storybook documentation.",
          "Improved component accessibility through semantic markup, keyboard interaction, focus management and testing with NVDA and axe.",
          "Created reusable AI skills and development guidelines, and internal tooling to map component and CMS usage across 500+ production pages, supporting migration and deprecation decisions.",
        ],
      },
      {
        period: "2020–2023",
        title: "Frontend Developer / Tech Lead — Airline Products",
        bullets: [
          "Helped establish the company's first design team and introduce structured UX practices.",
          "Led the design system foundations for a white-label airline booking platform.",
          "Defined product workflows, wireframes and reusable Angular components.",
          "Designed and developed Newshore Disruptions and an automated HTML email workflow.",
        ],
      },
      {
        period: "2016–2020",
        title: "Designer / Frontend Developer",
        bullets: [
          "Responsible for frontend development and maintenance across Vueling's website, including its booking engine, working closely with the client's design team.",
          "Refactored legacy frontend code to improve consistency and maintainability.",
          "Helped establish frontend and UI/UX practices within a predominantly backend-focused service company.",
        ],
      },
    ],
  },
  timeline: [
    {
      period: "2008–2010 · 2011–2016",
      title: "Bryte",
      role: "Web Designer / Frontend Developer",
      bullets: [
        "Designed and developed websites for clients including Natura Selection, L'Illa Diagonal and Vicens Vives.",
        "Built reusable frontend templates and automated campaign-page production.",
        "Developed interfaces focused on web standards, usability, accessibility and SEO.",
      ],
    },
    {
      period: "2013–2014",
      title: "Freelance collaborations",
      role: "Frontend Developer / Designer",
      paragraphs: [
        {
          organisations: "PromoFarma",
          text: "Contributed to the early development of its website, translating wireframes into frontend interfaces using HTML, Sass and Ruby.",
        },
        {
          organisations: "S4K Research",
          text: "Developed responsive web interfaces and HTML email templates with a focus on cross-browser and email client compatibility.",
        },
      ],
    },
    {
      period: "2010–2011",
      title: "Atrápalo",
      role: "HTML Email Developer",
      paragraphs: [
        {
          text: "Developed newsletters, microsites and blogs using XHTML, CSS and Smarty. Working within an established product team deepened my understanding of reusable components, refactoring and long-term product development.",
        },
      ],
    },
    {
      period: "2000–2010",
      title: "Earlier professional experience",
      role: "Web Designer / Frontend Developer",
      paragraphs: [
        {
          organisations: "Lextrend · SF Creative Group · CodingHeads",
          text: "Specialised in semantic HTML/CSS, web standards, cross-browser compatibility and translating visual designs into functional interfaces.",
        },
        {
          organisations: "Publicidade Interativa",
          text: "Digital advertising and frontend development for L'Oréal Paris.",
        },
        {
          organisations: "Sirius Interativa",
          text: "Graphic and web design, interactive experiences, animation and my first introduction to usability and human–computer interaction.",
        },
      ],
    },
  ],
};
