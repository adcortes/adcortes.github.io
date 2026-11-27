import type { WorkSection } from "./types";

/*
 * Three projects: what the product is, then specific contributions, then
 * stack and practices. Evidence rather than narrative — a reader who only
 * skims the bullets should still get the substance.
 */
export const work: WorkSection = {
  label: "Selected Work",
  projects: [
    {
      id: "airline",
      context: "Professional work · Newshore / FLYR",
      title: "Airline booking & disruption products",
      summary:
        "White-label airline booking platforms and operational tools covering flight search, reservations, check-in and disruption management.",
      contributions: [
        "UX definition, wireframing and interface design for passenger and operational workflows.",
        "Design and development of reusable Angular components and multi-brand design systems.",
        "Accessibility improvements across booking flows and shared components.",
        "Design and development of an airline disruption management tool, including automated passenger communications.",
        "Established Storybook documentation, frontend best practices and component guidelines in collaboration with the technical lead.",
        "Created reusable AI skills and prompts to support UI/UX consistency, accessibility checks and automated Storybook story generation across the development team.",
        "Collaboration with product, design and engineering teams to define and implement new features.",
      ],
      stack: "Angular · TypeScript · SCSS · Angular Material · Storybook · Umbraco · Figma",
      practices: "Design Systems · Web Accessibility · Developer Experience · AI-assisted Development",
      visual: {
        kind: "placeholder",
        note: "Conceptual artwork — not yet designed",
        ratio: "4 / 3",
      },
      provisionalNote: "Artwork not yet designed.",
    },
    {
      id: "kosmos",
      context: "Independent product",
      status: "In development",
      title: "Kosmos — Lightweight EMR",
      summary:
        "A lightweight electronic medical record application designed to simplify patient management, appointment scheduling and clinical workflows for small clinics.",
      contributions: [
        "Product discovery, requirements definition, wireframing and UX/UI design.",
        "Role-based workflows tailored to doctors and administrative staff.",
        "Design and development of an intuitive clinical workspace, focused on reducing complexity during consultations.",
        "Reusable components, accessible interfaces and responsive layouts.",
        "AI-assisted development supported by structured documentation and automated testing.",
      ],
      stack: "Next.js · React · TypeScript · Tailwind CSS · shadcn/ui · PostgreSQL · Supabase · Vitest · Playwright",
      practices: "Product Design · UX Engineering · Accessibility · AI-assisted Development",
      visual: {
        kind: "placeholder",
        note: "Conceptual artwork — not yet designed",
        ratio: "4 / 3",
      },
      provisionalNote: "Artwork not yet designed.",
    },
    {
      id: "email-foundry",
      context: "Independent project",
      status: "In development",
      title: "Email Foundry",
      summary:
        "A reusable development framework for building responsive, accessible and multi-brand HTML emails, informed by my professional experience with email development.",
      contributions: [
        "Modular email architecture with reusable components and configurable design tokens.",
        "Separation of content, presentation and brand configuration.",
        "Responsive layouts and accessibility tailored to email client constraints.",
        "Automated rendering, component testing and visual regression testing.",
        "AI-assisted development supported by structured documentation and shared engineering guidelines.",
      ],
      stack: "MJML · TypeScript · Zod · Vitest · Playwright",
      practices: "Component Architecture · Design Systems · Email Accessibility · Developer Experience",
      postscript:
        "The first reference implementation focuses on airline transactional emails, with an architecture designed to support other industries and use cases.",
      visual: {
        kind: "placeholder",
        note: "Conceptual artwork — not yet designed",
        ratio: "4 / 3",
      },
      provisionalNote: "Artwork not yet designed.",
    },
  ],

  /*
   * A compact subsection rather than a section of its own: one sentence each,
   * a role line, and a link where the site still exists. No images, no tags,
   * secondary to the three entries above.
   *
   * Only these three. Gran Jonquera, Editorial Salvat and Bruguer are
   * deliberately excluded, as are Vicens Vives and Atrápalo — both of which
   * belong to Experience, not here.
   */
  earlier: {
    label: "Earlier Work",
    items: [
      {
        name: "Natura Selection",
        description:
          "Ecommerce website for a lifestyle brand, with a focus on product presentation and catalogue navigation.",
        role: "Web Design · Frontend Development",
        link: { label: "naturaselection.com", href: "https://naturaselection.com/", external: true },
      },
      {
        name: "L'Illa Diagonal",
        description:
          "Responsive website for a shopping centre in Barcelona, bringing together its stores, services and activities.",
        role: "Web Design · Frontend Development",
        link: { label: "lilla.com", href: "https://lilla.com/", external: true },
      },
      {
        name: "Boekie Boekie",
        description:
          "A playful, interactive web experience for a Dutch children's art and literature magazine, exploring animation and non-linear navigation.",
        role: "Creative Design · Frontend Development",
        link: {
          label: "boekie-boekie.nl",
          href: "https://boekie-boekie.nl/Wonderkamers/BoekieBoekie-bouwt.html",
          external: true,
        },
      },
    ],
  },
};
