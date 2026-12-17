import type { EmailFoundryPage } from "./types";

/*
 * NO RENDER UNDER `sources` EXISTS YET, so every version falls back to the
 * placeholder and the full-preview link is absent rather than dead. Dropping
 * the files in at these paths is the whole of the change; see README.md.
 */

const RENDERS = "/email-foundry/airlines";

export const emailFoundry: EmailFoundryPage = {
  title: "Email Foundry — Adriana Cortes",
  description:
    "A framework for building responsive HTML emails with MJML and TypeScript. One airline check-in email, shown as a white-label template, a branded version and a custom layout.",

  intro: {
    back: { label: "Back to Selected Work", href: "/#work" },
    context: "Independent project",
    title: "Email Foundry",
    lead: "Email Foundry is a framework for building responsive HTML emails with MJML and TypeScript. Reusable components and design tokens support white-label templates, brand themes, and custom modules for layouts that need them.",
  },

  showcase: {
    labels: {
      examplesHeading: "Email examples",
      exampleLegend: "Example",
      versionLegend: "Version",
      widthLegend: "Preview width",
      widthDesktop: "Desktop",
      widthMobile: "Mobile",
      modeLegend: "Email colour mode",
      modeLight: "Light",
      modeDark: "Dark",
      previewLabel: "Email preview",
      previewLink: "Open full browser preview",
      previewLinkContext: "of {version}",
      frameTitle: "{version}, shown in the email preview",
      placeholder: "Placeholder · final email artwork to come",
      exampleStatus: "{example}, showing {version}",
    },

    defaults: { width: "desktop", mode: "light" },

    industries: [
      {
        id: "airlines",
        label: "Airlines",
        examples: [
          {
            id: "check-in-complete",
            title: "Check-in complete",
            description:
              "Compare a white-label template, the same layout with flyadeal branding, and a version with custom modules.",
            note: "The flyadeal variants were created for this portfolio.",
            versions: [
              {
                id: "white-label",
                name: "White-label",
                sources: {
                  light: `${RENDERS}/check-in-complete/white-label.light.html`,
                  dark: `${RENDERS}/check-in-complete/white-label.dark.html`,
                },
              },
              {
                id: "flyadeal-branded",
                name: "flyadeal · Branded template",
                sources: {
                  light: `${RENDERS}/check-in-complete/flyadeal-branded.light.html`,
                  dark: `${RENDERS}/check-in-complete/flyadeal-branded.dark.html`,
                },
              },
              {
                id: "flyadeal-custom",
                name: "flyadeal · Custom layout",
                sources: {
                  light: `${RENDERS}/check-in-complete/flyadeal-custom.light.html`,
                  dark: `${RENDERS}/check-in-complete/flyadeal-custom.dark.html`,
                },
              },
            ],
          },
          {
            /*
             * DRAFT, and so absent from the page: the description below is
             * placeholder copy and no render exists. It is here to exercise
             * the second-example path; clearing `draft` is what publishes it.
             */
            id: "check-in-open",
            title: "Check-in open",
            description: "Placeholder copy · the second example is not ready to show.",
            draft: true,
            versions: [
              {
                id: "white-label",
                name: "White-label",
                sources: {
                  light: `${RENDERS}/check-in-open/white-label.light.html`,
                  dark: `${RENDERS}/check-in-open/white-label.dark.html`,
                },
              },
            ],
          },
        ],
      },
    ],
  },

  explanation: {
    heading: "How Email Foundry works",
    lead: "Email Foundry turns validated data and reusable modules into responsive HTML emails, then checks them in browsers and real inboxes.",
    cards: [
      {
        title: "Template data & themes",
        text: "Zod validates the email data. Theme tokens define the brand’s colors, typography, and logo.",
      },
      {
        title: "Reusable modules & HTML rendering",
        text: "TypeScript assembles the email from shared modules. Custom layouts can replace individual modules before MJML compiles the result to responsive HTML.",
      },
      {
        title: "Automated checks & inbox QA",
        text: "Unit tests check component output, and Playwright checks for visual regressions in browser previews. Real inbox checks cover layout, readability, and dark mode.",
      },
    ],
  },
};
