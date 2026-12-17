import { expect, test, type Page } from "@playwright/test";

import { resolveRenders } from "../src/components/email-foundry/renders";
import { emailFoundry } from "../src/content/email-foundry";
import { work } from "../src/content/work";

/*
 * The real email renders do not exist yet, so everything that depends on them
 * is skipped rather than asserted against a placeholder: a test that passes
 * because the feature is absent is worse than no test.
 */

const ROUTE = "/email-foundry";

const { showcase, intro } = emailFoundry;
const { labels } = showcase;
const examples = showcase.industries[0]!.examples;
const published = examples.filter((example) => !example.draft);
const example = published[0]!;
const versions = example.versions;

const renders = resolveRenders(published);
const hasRenders = [...renders.values()].some((entry) => entry.light || entry.dark);

const DESKTOP = { width: 1440, height: 900 };
const PHONE = { width: 390, height: 844 };

const stage = (page: Page) => page.locator("[data-ef-stage]");
const version = (page: Page, id: string) => page.locator(`[data-ef-version][value="${id}"]`);

/* The inputs are `.sr-only`, so a visitor hits the label around them — and
   that is the only way past Playwright's check on a 1px target. */
const choose = (control: ReturnType<Page["locator"]>) =>
  control.locator("xpath=ancestor::label[1]").click();

const chooseVersion = (page: Page, id: string) => choose(version(page, id));
const chooseWidth = (page: Page, value: string) =>
  choose(page.locator(`[data-ef-width][value="${value}"]`));
const chooseMode = (page: Page, value: string) =>
  choose(page.locator(`[data-ef-mode][value="${value}"]`));

const ready = async (page: Page) => {
  await page.goto(ROUTE);
  await expect(page.locator("[data-ef]")).toHaveAttribute("data-ef-ready", "");
};

test("the page is reachable from the Email Foundry card, and goes back to it", async ({ page }) => {
  await page.goto("/");

  const project = page.locator("#work article", { has: page.locator("#project-email-foundry") });
  const link = project.getByRole("link", { name: /Project page/ });
  await expect(link).toHaveAttribute("href", ROUTE);

  /* The card must not offer a second, inactive placeholder for the same
     destination — that was "Live project" before this page existed. */
  await expect(project.getByRole("link", { name: /Live project/ })).toHaveCount(0);

  await link.click();
  await expect(page.locator("h1")).toHaveText(intro.title);
  await expect(page.locator(".project-intro__back")).toHaveAttribute("href", intro.back.href!);
});

test("the home header is here, pointing back at the home page's sections", async ({ page }) => {
  await page.setViewportSize(DESKTOP);
  await ready(page);

  await expect(page.locator("header .wordmark")).toHaveAttribute("href", "/");
  await expect(page.locator("#primary-nav a")).toHaveText([
    "Profile",
    "Work",
    "Experience",
    "Contact",
  ]);
  await expect(page.locator("#primary-nav a").first()).toHaveAttribute("href", "/#profile");
  /* The back-to-top returns to a masthead this page does not have. */
  await expect(page.locator('a[href="#top"]')).toHaveCount(0);
});

/* No numbered SectionHeading here: each section is named by the content it
   already shows, and the number would be a third thing to read. */
test("the sections are named by plain h2s, with no numbers", async ({ page }) => {
  await page.setViewportSize(DESKTOP);
  await ready(page);

  const outline = await page.evaluate(() =>
    [...document.querySelectorAll("h1,h2,h3")].map((heading) => ({
      level: Number(heading.tagName[1]),
      text: heading.textContent!.trim(),
    })),
  );

  expect(outline.map((entry) => `${entry.level} ${entry.text}`)).toEqual([
    "1 Email Foundry",
    `2 ${example.title}`,
    `2 ${emailFoundry.explanation.heading}`,
    ...emailFoundry.explanation.cards.map((card) => `3 ${card.title}`),
  ]);

  await expect(page.locator(".section-heading")).toHaveCount(0);

  for (const [index, id] of ["showcase-title", "explain-title"].entries()) {
    await expect(page.locator("main section").nth(index)).toHaveAttribute("aria-labelledby", id);
    await expect(page.locator(`#${id}`)).toHaveRole("heading");
  }
});

/* The number is gone, so the title starts where the grid does. */
test("the explanation heading is flush with the content grid", async ({ page }) => {
  await page.setViewportSize(DESKTOP);
  await ready(page);

  const heading = (await page.locator(".explain__heading").boundingBox())!;
  const card = (await page.locator(".explain__card").first().boundingBox())!;
  expect(heading.x).toBeCloseTo(card.x, 0);
});

test("the rail names the versions and nothing else", async ({ page }) => {
  await page.setViewportSize(DESKTOP);
  await ready(page);

  const group = page.getByRole("group", { name: labels.versionLegend });
  await expect(group.getByRole("radio")).toHaveCount(versions.length);
  await expect(group.locator(".ef-opt__body")).toHaveText(versions.map((entry) => entry.name));

  await expect(page.locator("h2").first()).toHaveText(example.title);
  await expect(page.locator(".ef-about__desc")).toHaveText(example.description);
  await expect(page.locator(".ef-about__note")).toHaveText(example.note!);
});

/* A draft example has neither approved copy nor a render, so it must not reach
   the controls on either breakpoint. */
test("a draft example is not offered", async ({ page }) => {
  const drafts = examples.filter((entry) => entry.draft);
  expect(drafts.length, "no draft example to check").toBeGreaterThan(0);

  await page.setViewportSize(DESKTOP);
  await ready(page);

  for (const draft of drafts) {
    await expect(page.locator(`[data-ef-about="${draft.id}"]`)).toHaveCount(0);
    await expect(page.getByText(draft.title, { exact: true })).toHaveCount(0);
  }
});

test("the preview settings sit in the toolbar, above the email", async ({ page }) => {
  await page.setViewportSize(DESKTOP);
  await ready(page);

  const toolbar = page.locator(".ef-toolbar");
  await expect(toolbar.getByRole("group", { name: labels.widthLegend })).toHaveCount(1);
  await expect(toolbar.getByRole("group", { name: labels.modeLegend })).toHaveCount(1);
  await expect(toolbar).toContainText(labels.previewLabel);

  const toolbarBottom = (await toolbar.boundingBox())!.y + (await toolbar.boundingBox())!.height;
  expect(toolbarBottom).toBeLessThanOrEqual((await stage(page).boundingBox())!.y + 1);

  /* Light and Dark, once: one colour-mode control serves every width. */
  await expect(page.locator("[data-ef-mode]")).toHaveCount(2);
});

test.describe("settings", () => {
  test.use({ viewport: DESKTOP });

  test("width and mode survive a change of version", async ({ page }) => {
    await ready(page);

    await chooseWidth(page, "mobile");
    await chooseMode(page, "dark");

    for (const entry of versions) {
      await chooseVersion(page, entry.id);
      await expect(stage(page)).toHaveAttribute("data-ef-width", "mobile");
      await expect(stage(page)).toHaveAttribute("data-email-mode", "dark");
      await expect(version(page, entry.id)).toBeChecked();
    }
  });

  test("the email's colour mode is independent of the site's", async ({ page }) => {
    await ready(page);

    await chooseMode(page, "dark");
    await expect(page.locator("html")).toHaveAttribute("data-mode", "light");

    await page.locator("[data-mode-toggle]").click();
    await expect(page.locator("html")).toHaveAttribute("data-mode", "dark");
    await expect(stage(page)).toHaveAttribute("data-email-mode", "dark");

    await chooseMode(page, "light");
    await expect(stage(page)).toHaveAttribute("data-email-mode", "light");
    /* The site stayed where the visitor put it. */
    await expect(page.locator("html")).toHaveAttribute("data-mode", "dark");
  });

  test("switching version moves neither focus nor the page", async ({ page }) => {
    await ready(page);
    await page.evaluate(() => window.scrollTo(0, 500));

    await version(page, versions[1]!.id).focus();
    const before = await page.evaluate(() => window.scrollY);

    await page.keyboard.press("ArrowDown");

    await expect(version(page, versions[2]!.id)).toBeChecked();
    await expect(version(page, versions[2]!.id)).toBeFocused();
    expect(await page.evaluate(() => window.scrollY)).toBe(before);
  });
});

/* The bug this guards is the rail's radios and the phone's selects keeping
   separate selections. */
test("the rail and the phone pickers stay in step across the breakpoint", async ({ page }) => {
  await page.setViewportSize(DESKTOP);
  await ready(page);

  await chooseVersion(page, versions[2]!.id);
  await chooseMode(page, "dark");

  await page.setViewportSize(PHONE);
  const select = page.locator("[data-ef-version-select]:visible");
  await expect(select).toHaveValue(versions[2]!.id);
  await expect(stage(page)).toHaveAttribute("data-email-mode", "dark");

  await select.selectOption(versions[0]!.id);
  await chooseMode(page, "light");

  await page.setViewportSize(DESKTOP);
  await expect(version(page, versions[0]!.id)).toBeChecked();
  await expect(stage(page)).toHaveAttribute("data-email-mode", "light");
});

/* 1050 and 680 are wide viewports whose preview is too narrow for it: the
   control follows the preview's width, not the viewport's. */
for (const { width, shown } of [
  { width: 1440, shown: true },
  { width: 1050, shown: false },
  { width: 800, shown: true },
  { width: 680, shown: false },
  { width: 390, shown: false },
]) {
  test(`the width control is ${shown ? "offered" : "withheld"} at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await ready(page);

    const group = page.locator("[data-ef-width-group]");
    if (shown) await expect(group).toBeVisible();
    else await expect(group).toBeHidden();

    /* Light / Dark is offered at every width. */
    await expect(page.getByRole("group", { name: labels.modeLegend })).toBeVisible();
  });
}

test("a width chosen while the control is shown is restored when it returns", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await ready(page);

  await chooseWidth(page, "mobile");
  await expect(stage(page)).toHaveAttribute("data-ef-width", "mobile");

  await page.setViewportSize({ width: 680, height: 900 });
  await expect(page.locator("[data-ef-width-group]")).toBeHidden();
  /* Responsive: the email takes the area it has. */
  expect(await page.locator("[data-ef-view]").evaluate((node) => node.clientWidth)).toBeGreaterThan(
    400,
  );

  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(page.locator("[data-ef-width-group]")).toBeVisible();
  await expect(page.locator('[data-ef-width][value="mobile"]')).toBeChecked();
  await expect(page.locator("[data-ef-view]")).toHaveCSS("width", "375px");
});

/* A control hidden behind the breakpoint must leave the tab order with it. */
for (const [label, viewport, controls] of [
  ["desktop", DESKTOP, [`ef-version-${example.id}`, "ef-width", "ef-mode"]],
  ["phone", PHONE, ["SELECT", "ef-mode"]],
] as const) {
  /* With a render the link and the frame itself follow the settings, which is
     the order the handoff states. */
  const expected = hasRenders ? [...controls, "A", "IFRAME"] : [...controls];

  test(`the tab order is the visible controls alone · ${label}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await ready(page);

    await page.locator(".project-intro__back").focus();

    const stops: string[] = [];
    for (let index = 0; index < 14; index += 1) {
      await page.keyboard.press("Tab");
      const stop = await page.evaluate(() => {
        const active = document.activeElement as HTMLElement | null;
        if (!active?.closest("[data-ef]")) return null;
        return active.getAttribute("name") ?? active.tagName;
      });
      if (stop && stops.at(-1) !== stop) stops.push(stop);
    }

    expect(stops).toEqual(expected);
  });
}

test("the controls carry names only", async ({ page }) => {
  await page.setViewportSize(DESKTOP);
  await ready(page);

  const showcaseRegion = page.locator("[data-ef]");
  await expect(showcaseRegion).not.toContainText("Independent portfolio concept");
  await expect(showcaseRegion).not.toContainText("Preview settings stay the same");
  await expect(page.locator(".ef-dots, [data-ef-meta]")).toHaveCount(0);
});

test.describe("with JavaScript disabled", () => {
  test.use({ javaScriptEnabled: false, viewport: DESKTOP });

  test("the default example renders and no control is offered", async ({ page }) => {
    await page.goto(ROUTE);

    await expect(page.locator("h1")).toHaveText(intro.title);
    await expect(page.locator(".ef-example-title")).toHaveText(example.title);
    await expect(stage(page)).toHaveAttribute("data-email-mode", showcase.defaults.mode);

    for (const selector of [".ef-choice", ".ef-picker", ".ef-toolbar__settings"]) {
      await expect(page.locator(selector).first()).toBeHidden();
    }
  });
});

test("the full-preview link appears only where a render exists", async ({ page }) => {
  await page.setViewportSize(DESKTOP);
  await ready(page);

  await expect(page.locator("[data-ef-open]")).toHaveCount(hasRenders ? 1 : 0);
});

test.describe("real renders", () => {
  test.skip(!hasRenders, "no email renders are committed under public/ yet");
  test.use({ viewport: DESKTOP });

  test("the full preview follows the selected version and mode", async ({ page }) => {
    await ready(page);

    for (const entry of versions) {
      await chooseVersion(page, entry.id);
      for (const mode of ["light", "dark"] as const) {
        await chooseMode(page, mode);
        await expect(page.locator("[data-ef-open]")).toHaveAttribute("href", entry.sources[mode]);
      }
    }
  });

  /* The page scrolls, never the preview: the frame is as tall as the document
     inside it, at every width and for every version. */
  test("the preview frame takes its document's height", async ({ page }) => {
    await ready(page);

    const fits = async () =>
      page.locator("[data-ef-frame]").evaluate((frame) => {
        const node = frame as HTMLIFrameElement;
        const inner = node.contentDocument?.documentElement;
        if (!inner) return false;
        return inner.scrollHeight <= node.getBoundingClientRect().height + 2;
      });

    await expect.poll(fits).toBe(true);

    await chooseWidth(page, "mobile");
    await expect.poll(fits).toBe(true);

    for (const entry of versions.slice(1)) {
      await chooseVersion(page, entry.id);
      await expect.poll(fits).toBe(true);
    }
  });
});

/* Asserted against the data, not the page: an absent link renders nothing. */
test("the Email Foundry card keeps its repository placeholder non-interactive", async () => {
  const project = work.projects.find((entry) => entry.id === "email-foundry")!;
  const repository = project.links!.find((link) => link.label === "GitHub")!;

  expect(repository.href, "no repository destination has been confirmed").toBeUndefined();
  expect(repository.provisional).toBe(true);
});
