/*
 * The CV. Editorially independent of the site: the portfolio introduces, this
 * document evidences. Nothing here is invented to fill a gap.
 *
 * The scope of every claim is deliberate. UI component implementation,
 * configuration, theming, documentation and collaboration are described as
 * such; application architecture, business logic and data integration are
 * not claimed, and accessibility is stated as applying WCAG criteria, never
 * as conformance. Keep that boundary when editing.
 */
import type { CvContent } from "./cv-types";

/*
 * adcortes.com does not resolve yet, so this renders as plain text. Dropping
 * `provisional` is the only change needed once it does.
 */
const portfolio = {
  label: "adcortes.com",
  href: "https://adcortes.com",
  external: true,
  provisional: true,
};

export const cv: CvContent = {
  meta: {
    lang: "en",
    documentTitle: "Adriana Cortes — UX Engineer · UI Developer — CV",
    fileName: "adriana-cortes-cv.pdf",
  },

  header: {
    name: { lead: "Adriana ", accent: "Cortes" },
    title: "UX Engineer · UI Developer",
    qualifier: "Design systems · Accessibility · Interface implementation",
    location: "Barcelona, Spain",
    links: [
      { label: "hello@adcortes.com", href: "mailto:hello@adcortes.com" },
      { label: "linkedin.com/in/adcortes", href: "https://www.linkedin.com/in/adcortes/", external: true },
      { label: "github.com/adcortes", href: "https://github.com/adcortes", external: true },
      portfolio,
    ],
  },

  labels: {
    summary: "Profile",
    competencies: "Core competencies",
    experience: "Experience",
    education: "Education",
    languages: "Languages",
  },

  summary: [
    "UX Engineer and UI Developer with a background in graphic design and extensive experience in digital product development. I specialise in semantic HTML, CSS, accessibility, reusable UI components and design systems, turning design intent into functional, maintainable interfaces.",
    "Working across both design and development lets me contribute throughout the process, from early exploration and prototyping to implementation and quality assurance — collaborating with product, design, engineering and QA teams, exploring alternatives and resolving interface questions early.",
  ],

  competencies: [
    {
      label: "Interface implementation",
      items: [
        "Semantic HTML",
        "Modern CSS (Grid, Flexbox, custom properties)",
        "SCSS",
        "BEM",
        "Responsive layout",
        "Cross-browser behaviour",
      ],
    },
    {
      label: "Accessibility",
      items: [
        "Applying WCAG 2.2 AA success criteria to UI components",
        "Semantics and ARIA",
        "Keyboard interaction and focus management",
        "Testing with NVDA and axe",
      ],
    },
    {
      label: "Design systems",
      items: [
        "Reusable UI components",
        "Design tokens",
        "Multi-brand theming",
        "Storybook documentation",
        "Usage guidelines and conventions",
      ],
    },
    {
      label: "Design and UX",
      items: [
        "Wireframing",
        "Interface design",
        "Figma",
        "Prototyping in code",
        "Interaction and usability review",
      ],
    },
    {
      label: "HTML email",
      items: [
        "Responsive, multi-client email templates",
        "Reusable email build workflows",
        "Cross-client testing",
      ],
    },
    {
      label: "Collaboration",
      items: [
        "Requirement and design review across product, design, engineering and QA",
        "UI implementation guidance and mentoring",
        "Clarifying expected interface behaviour for QA",
      ],
    },
    {
      label: "Working practices",
      items: [
        "Angular component development (templates, styles, component inputs and outputs)",
        "TypeScript in a component context",
        "Angular Material",
        "Umbraco CMS component configuration",
        "Git",
        "AI-assisted development with documented conventions",
      ],
    },
  ],

  experience: [
    {
      organisation: "FLYR",
      title: "UI/UX Developer / UX Engineer",
      location: "Barcelona, Spain",
      period: "Aug 2023 – Present",
      intro:
        "Frontend modernisation of Avianca’s web platform, working with designers, developers, QA, product and client teams.",
      bullets: [
        "Responsible for the frontend design system and its Storybook documentation: reusable Angular UI components built with BEM and atomic design principles, multi-brand theming, accessibility guidance and usage guidelines.",
        "Contributed to the migration from a shared platform to a standalone Angular SPA with a headless Umbraco CMS, focusing on UI refactoring, reusable components, declarative component configuration, responsive grid systems and content editing workflows.",
        "Applied WCAG 2.2 AA criteria across shared components — semantics, ARIA, keyboard interaction, focus management, validation and messaging — testing with NVDA and axe.",
        "Created internal tooling to map component and CMS usage across more than 500 production pages, supporting migration and deprecation decisions.",
        "Created reusable AI skills, coding conventions and pull-request validation guidance to keep component implementation, the design system and Storybook consistent.",
      ],
    },
    {
      organisation: "Newshore (a FLYR Labs company)",
      title: "UX/UI Developer — Product & Frontend Foundations",
      location: "Barcelona, Spain",
      period: "May 2020 – Aug 2023",
      intro:
        "As Newshore moved from a service business to a product model, I helped build its design capability and the frontend foundations of its white-label Internet Booking Engine, adopted by airlines including HK Express, La Compagnie and Paranair.",
      bullets: [
        "Defined the initial design system structure for the reusable booking engine and implemented reusable Angular UI components integrated with Umbraco CMS, so each airline could be themed and configured rather than rebuilt.",
        "Helped establish the company’s first design team, introduced structured UX and product design practices, and moved the design workflow from Photoshop to Figma, componentising the interface along the way.",
        "Designed the interface and built the frontend of Newshore Disruptions, a tool for managing airline disruptions and automating passenger communications.",
        "Created a reusable HTML email build workflow with Nunjucks, SCSS, JSON and Gulp, including automated rendering, CSS inlining and cross-client testing.",
        "Coordinated UX and frontend implementation decisions across design, product and development teams.",
      ],
    },
    {
      organisation: "Newshore",
      title: "Designer / Frontend Developer",
      location: "Barcelona, Spain",
      period: "May 2016 – May 2020",
      intro:
        "A service business at the time, predominantly backend-focused when I joined; I contributed to building its frontend and UI/UX capability.",
      bullets: [
        "Frontend development and maintenance of Vueling’s booking engine and corporate websites, working with the client’s design team, and of the frontend experience for a hotel booking platform.",
        "Refactored and reorganised legacy frontend code to improve consistency and maintainability.",
        "Helped establish frontend and UI/UX practices and demonstrate their value across client projects.",
      ],
    },
    {
      organisation: "Bryte",
      title: "Designer / Frontend Developer",
      location: "Barcelona, Spain",
      period: "Feb 2011 – May 2016",
      bullets: [
        "Designed and developed websites for clients including Natura Selection, L’Illa Diagonal and Vicens Vives.",
        "Built a reusable landing-page system for Editorial Salvat’s subscription collections, pairing standardised templates with a distinct visual identity for each launch, and automated the production of campaign pages.",
        "Contributed visual identity, logo design and website implementation for Gran Jonquera.",
      ],
    },
    {
      organisation: "Freelance",
      title: "Frontend Developer / HTML Email Developer",
      period: "May 2013 – Apr 2014",
      arrangement: "part-time, alongside Bryte",
      ledBullets: [
        {
          lead: "PromoFarma, via Nova Ventus Consulting",
          text: "translated wireframes and designs into frontend interfaces with HTML, Sass and Ruby for the early build of its website.",
        },
        {
          lead: "S4K, Sweden",
          text: "built responsive frontend interfaces and HTML email templates, focused on cross-browser and email-client compatibility.",
        },
      ],
    },
    {
      organisation: "Atrápalo.com",
      title: "HTML Email Developer",
      location: "Barcelona, Spain",
      period: "Sep 2010 – Feb 2011",
      bullets: [
        "Built newsletters, microsites and blogs with XHTML, CSS, Smarty templates and SVN, inside an established product team.",
      ],
    },
    {
      organisation: "Bryte",
      title: "HTML/CSS and Web Standards Specialist",
      location: "Barcelona, Spain",
      period: "Feb 2008 – Sep 2010",
      bullets: [
        "Coordinated design and frontend work across client web projects, from wireframes through delivery, building HTML/CSS interfaces grounded in web standards, semantic markup, usability, accessibility and SEO; also produced Flash animations and Adobe Flex interfaces.",
      ],
    },
    {
      organisation: "Earlier roles",
      title: "Web Designer / Frontend Developer",
      period: "2000 – 2010",
      ledBullets: [
        {
          lead: "CodingHeads · SF Creative Group · Lextrend",
          text: "translated Photoshop designs into functional web interfaces with HTML, CSS, JavaScript and jQuery, when HTML and CSS implementation was a specialist role in itself. Semantic, well-structured markup, web standards, SEO-friendly and accessible implementation, cross-browser compatibility and accurate design implementation, delivered at pace.",
        },
        {
          lead: "Publicidade Interativa · Sirius Interativa, Brazil",
          text: "digital advertising and frontend development for L’Oréal Paris; earlier, graphic and web design, interactive experiences and animation, where I was first introduced to usability and human–computer interaction.",
        },
      ],
    },
  ],

  education: [
    {
      qualification: "Bachelor of Graphic Design",
      institution: "Universidade Federal do Rio de Janeiro",
      period: "1996 – 2002",
    },
  ],

  languages: [
    "Portuguese — native",
    "Spanish — full professional",
    "English — professional working proficiency",
    "Catalan — elementary",
  ],
};
