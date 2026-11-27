import type { ExperienceSection } from "./types";

/*
 * Newshore and FLYR are one entry with three roles, so the progression is
 * visible and the acquisition does not read as two unrelated jobs. Detail
 * tapers on purpose: the current role carries the most bullets, each earlier
 * one fewer. Currently employed at FLYR.
 */
export const experience: ExperienceSection = {
  label: "Experience",
  entries: [
    {
      organisation: "Newshore / FLYR",
      period: "May 2016 – Present",
      intro:
        "I joined Newshore as a freelance developer in 2016 and grew alongside the company as it evolved from a service provider into an airline technology product company, later becoming part of FLYR.",
      roles: [
        {
          title: "UI/UX Developer / UX Engineer — Avianca",
          period: "2023 – Present",
          bullets: [
            "Contributed to Avianca's Angular frontend modernisation and CMS integration.",
            "Led the frontend design system and Storybook documentation.",
            "Improved component accessibility through semantic markup, keyboard interaction, focus management and testing with NVDA and axe.",
            "Created reusable AI skills, development guidelines and internal tools supporting component governance across 500+ production pages.",
          ],
        },
        {
          title: "Frontend Developer / Tech Lead — Airline Products",
          period: "2020–2023",
          bullets: [
            "Helped establish the company's first design team and introduce structured UX practices.",
            "Led the design system foundations for a white-label airline booking platform.",
            "Defined product workflows, wireframes and reusable Angular components.",
            "Designed and developed Newshore Disruptions and an automated HTML email workflow.",
          ],
        },
        {
          title: "Designer / Frontend Developer",
          period: "2016–2020",
          bullets: [
            "Responsible for frontend development and maintenance across Vueling's website, including its booking engine, working closely with the client's design team.",
            "Refactored legacy frontend code to improve consistency and maintainability.",
            "Helped establish frontend and UI/UX practices within a predominantly backend-focused service company.",
          ],
        },
      ],
    },
    {
      organisation: "Bryte",
      period: "2008–2010 · 2011–2016",
      roles: [
        {
          title: "Web Designer / Frontend Developer",
          period: "2008–2010 · 2011–2016",
          bullets: [
            "Designed and developed websites for clients including Natura Selection, L'Illa Diagonal and Vicens Vives.",
            "Built reusable frontend templates and automated campaign-page production.",
            "Developed interfaces focused on web standards, usability, accessibility and SEO.",
          ],
        },
      ],
    },
    {
      organisation: "Freelance collaborations",
      roles: [
        {
          title: "Frontend Developer / Designer",
          period: "2013–2014",
          bullets: [
            "PromoFarma — Contributed to the early development of its website, translating wireframes into frontend interfaces using HTML, Sass and Ruby.",
            "S4K Research — Developed responsive web interfaces and HTML email templates with a focus on cross-browser and email client compatibility.",
          ],
        },
      ],
    },
    {
      organisation: "Atrápalo",
      roles: [
        {
          title: "HTML Email Developer",
          period: "2010–2011",
          summary:
            "Developed newsletters, microsites and blogs using XHTML, CSS and Smarty. Working within an established product team deepened my understanding of reusable components, refactoring and long-term product development.",
        },
      ],
    },
    {
      organisation: "Earlier professional experience",
      roles: [
        {
          title: "Web Designer / Frontend Developer",
          period: "2000–2010",
          bullets: [
            "Lextrend · SF Creative Group · CodingHeads — Specialised in semantic HTML/CSS, web standards, cross-browser compatibility and translating visual designs into functional interfaces.",
            "Publicidade Interativa — Digital advertising and frontend development for L'Oréal Paris.",
            "Sirius Interativa — Graphic and web design, interactive experiences, animation and my first introduction to usability and human–computer interaction.",
          ],
        },
      ],
    },
  ],
};
