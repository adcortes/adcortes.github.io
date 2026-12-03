import type { WorkSection } from "./types";

/*
 * Three projects: what the product is, then specific contributions, then
 * stack and practices. Evidence rather than narrative — a reader who only
 * skims the bullets should still get the substance.
 *
 * Project links exist only where a public destination has been confirmed. The
 * airline work is client work: no public deployment or repository is assumed.
 *
 * TEMPORARY, approved 2026-12-03: Kosmos's and Email Foundry's four links are
 * still unconfirmed (handoff §5 items 6-7) and carry `href: "#"` so the link
 * treatment can be reviewed. They must not be deployed. Removing the `href`
 * restores the real behaviour, which is that the link is not rendered at all.
 * tests/anchors.spec.ts holds the deployment gate.
 */
export const work: WorkSection = {
  label: "Selected Work",
  tagLabels: { stack: "Stack", practices: "Practices" },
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
      stack: ["Angular", "TypeScript", "SCSS", "Angular Material", "Storybook", "Umbraco", "Figma"],
      practices: ["Design Systems", "Web Accessibility", "Developer Experience", "AI-assisted Development"],
      artwork: {
        id: "airline",
        label: "Illustration: a boarding pass from Barcelona to Amsterdam, with its outline behind it",
        route: { from: "BCN", to: "AMS" },
        price: "€148",
      },
    },
    {
      id: "kosmos",
      context: "Independent product",
      status: "In development",
      title: "Kosmos — Lightweight EMR",
      links: [
        { label: "Live project", context: "Kosmos", external: true, provisional: true, href: "#" },
        { label: "GitHub", context: "Kosmos repository", external: true, provisional: true, href: "#" },
      ],
      summary:
        "A lightweight electronic medical record application designed to simplify patient management, appointment scheduling and clinical workflows for small clinics.",
      contributions: [
        "Product discovery, requirements definition, wireframing and UX/UI design.",
        "Role-based workflows tailored to doctors and administrative staff.",
        "Design and development of an intuitive clinical workspace, focused on reducing complexity during consultations.",
        "Reusable components, accessible interfaces and responsive layouts.",
        "AI-assisted development supported by structured documentation and automated testing.",
      ],
      stack: [
        "Next.js",
        "React",
        "TypeScript",
        "Tailwind CSS",
        "shadcn/ui",
        "PostgreSQL",
        "Supabase",
        "Vitest",
        "Playwright",
      ],
      practices: ["Product Design", "UX Engineering", "Accessibility", "AI-assisted Development"],
      artwork: {
        id: "kosmos",
        label: "Illustration: a weekly appointment schedule with one day and one appointment selected",
        days: ["M", "T", "W", "T", "F"],
        times: ["09:30", "10:15", "11:00"],
      },
    },
    {
      id: "email-foundry",
      context: "Independent project",
      status: "In development",
      title: "Email Foundry",
      links: [
        { label: "Live project", context: "Email Foundry", external: true, provisional: true, href: "#" },
        {
          label: "GitHub",
          context: "Email Foundry repository",
          external: true,
          provisional: true,
          href: "#",
        },
      ],
      summary:
        "A reusable development framework for building responsive, accessible and multi-brand HTML emails, informed by my professional experience with email development.",
      contributions: [
        "Modular email architecture with reusable components and configurable design tokens.",
        "Separation of content, presentation and brand configuration.",
        "Responsive layouts and accessibility tailored to email client constraints.",
        "Automated rendering, component testing and visual regression testing.",
        "AI-assisted development supported by structured documentation and shared engineering guidelines.",
      ],
      stack: ["MJML", "TypeScript", "Zod", "Vitest", "Playwright"],
      practices: ["Component Architecture", "Design Systems", "Email Accessibility", "Developer Experience"],
      note: "The first reference implementation focuses on airline transactional emails, with an architecture designed to support other industries and use cases.",
      artwork: {
        id: "email-foundry",
        label: "Illustration: an email layout built from modules, with one module lifted out of its slot",
      },
    },
  ],

  /*
   * A compact panel rather than a section of its own: one sentence each, a
   * discipline line, and a link where the site still exists.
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
        discipline: "Web Design · Frontend Development",
        link: {
          label: "Visit website",
          context: "Natura Selection",
          href: "https://naturaselection.com/",
          external: true,
        },
      },
      {
        name: "L'Illa Diagonal",
        description:
          "Responsive website for a shopping centre in Barcelona, bringing together its stores, services and activities.",
        discipline: "Web Design · Frontend Development",
        link: {
          label: "Visit website",
          context: "L'Illa Diagonal",
          href: "https://lilla.com/",
          external: true,
        },
      },
      {
        name: "Boekie Boekie",
        description:
          "A playful, interactive web experience for a Dutch children's art and literature magazine, exploring animation and non-linear navigation.",
        discipline: "Creative Design · Frontend Development",
        link: {
          label: "Visit website",
          context: "Boekie Boekie",
          href: "https://boekie-boekie.nl/Wonderkamers/BoekieBoekie-bouwt.html",
          external: true,
        },
      },
    ],
  },
};
