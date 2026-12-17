import { expect, test, type Page } from "@playwright/test";

import { resolveRenders } from "../src/components/email-foundry/renders";
import { emailFoundry } from "../src/content/email-foundry";
import { work } from "../src/content/work";

/*
 * Only some version/mode combinations have a committed render, so what the
 * suite asserts is derived from `resolveRenders` rather than assumed: a test
 * that passes because a file is absent is worse than no test.
 */

const ROUTE = "/email-foundry";

const { showcase, intro } = emailFoundry;
const { labels } = showcase;
const examples = showcase.industries[0]!.examples;
const published = examples.filter((example) => !example.draft);
const example = published[0]!;
const versions = example.versions;

const MODES = ["light", "dark"] as const;

const renders = resolveRenders(published);
const sourceFor = (versionId: string, mode: (typeof MODES)[number]) =>
  renders.get(`${example.id}/${versionId}`)?.[mode] ?? "";

const combinations = versions.flatMap((entry) =>
  MODES.map((mode) => ({ version: entry, mode, source: sourceFor(entry.id, mode) })),
);
const availableCombos = combinations.filter((entry) => entry.source);
const missingCombos = combinations.filter((entry) => !entry.source);
const hasRenders = availableCombos.length > 0;
const defaultSource = sourceFor(versions[0]!.id, showcase.defaults.mode);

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
  /* The frame itself follows the settings; it leaves the tab order with the
     email when the selected combination has no render. */
  const expected = defaultSource ? [...controls, "IFRAME"] : [...controls];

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
  /* "Open full browser preview" was removed: each export links to itself. */
  await expect(page.locator("[data-ef-open], .ef-open")).toHaveCount(0);
  await expect(showcaseRegion).not.toContainText("Open full browser preview");
});

test.describe("with JavaScript disabled", () => {
  test.use({ javaScriptEnabled: false, viewport: DESKTOP });

  test("the default example renders and no control is offered", async ({ page }) => {
    await page.goto(ROUTE);

    await expect(page.locator("h1")).toHaveText(intro.title);
    await expect(page.locator(".ef-example-title")).toHaveText(example.title);
    await expect(stage(page)).toHaveAttribute("data-email-mode", showcase.defaults.mode);

    const frame = page.locator("[data-ef-frame]");
    if (defaultSource) {
      await expect(frame).toHaveAttribute("src", defaultSource);
      await expect(page.locator("[data-ef-unavailable]")).toBeHidden();
    } else {
      await expect(frame).toBeHidden();
      await expect(page.locator("[data-ef-unavailable]")).toBeVisible();
    }

    for (const selector of [".ef-choice", ".ef-picker", ".ef-toolbar__settings"]) {
      await expect(page.locator(selector).first()).toBeHidden();
    }
  });
});

test.describe("real renders", () => {
  test.skip(!hasRenders, "no email renders are committed under public/ yet");
  test.use({ viewport: DESKTOP });

  const fileOf = (source: string) => source.split("/").pop()!;

  const frame = (page: Page) => page.locator("[data-ef-frame]");
  const message = (page: Page) => page.locator("[data-ef-unavailable]");

  const showing = async (page: Page, combo: (typeof combinations)[number]) => {
    await chooseVersion(page, combo.version.id);
    await chooseMode(page, combo.mode);
  };

  /* The page scrolls, never the preview: the frame is exactly as tall as the
     document inside it — no inner scrollbar, and no slack carried over from a
     wider layout, which is the half that only a shrink exposes. */
  test("the preview frame takes its document's height, at either width", async ({ page }) => {
    await ready(page);

    const fits = async () =>
      frame(page).evaluate((node) => {
        const doc = (node as HTMLIFrameElement).contentDocument;
        if (!doc?.body) return false;
        const height = node.getBoundingClientRect().height;
        return doc.documentElement.scrollHeight <= height + 2 && doc.body.scrollHeight >= height - 2;
      });

    for (const combo of availableCombos) {
      await showing(page, combo);
      await expect(frame(page)).toHaveAttribute("src", combo.source);

      await expect.poll(fits).toBe(true);
      await chooseWidth(page, "mobile");
      await expect.poll(fits).toBe(true);
      await chooseWidth(page, "desktop");
      await expect.poll(fits).toBe(true);
    }
  });

  test("each export's View in browser link opens that exact document", async ({
    page,
    context,
  }) => {
    await ready(page);

    for (const combo of availableCombos) {
      await showing(page, combo);

      const link = page
        .frameLocator("[data-ef-frame]")
        .getByRole("link", { name: /View in browser/ });

      /* Relative to the export's own location, so it resolves on the live site
         and on the preview server alike. */
      await expect(link).toHaveAttribute("href", fileOf(combo.source));
      await expect(link).toHaveAttribute("target", "_blank");
      await expect(link).toHaveAttribute("rel", "noopener");
      await expect(link).toHaveAccessibleName(/\(opens in a new tab\)/);

      const [opened] = await Promise.all([context.waitForEvent("page"), link.click()]);
      await opened.waitForLoadState();
      expect(new URL(opened.url()).pathname).toBe(combo.source);
      await opened.close();
    }
  });

  test("the demo's fictitious links do not navigate", async ({ page, context }) => {
    const combo = availableCombos[0]!;
    await ready(page);
    await showing(page, combo);

    const demo = page.frameLocator("[data-ef-frame]");
    const hrefs = await demo
      .locator("a")
      .evaluateAll((nodes) => nodes.map((node) => node.getAttribute("href")).filter(Boolean));

    /* The export's own "View in browser" is the only destination left. */
    expect(hrefs).toEqual([fileOf(combo.source)]);

    const location = () => demo.locator("body").evaluate(() => document.location.href);
    const before = await location();

    const cta = demo.locator("a:not([href])").first();
    await expect(cta).toBeVisible();

    const popup = page.waitForEvent("popup", { timeout: 1000 }).catch(() => null);
    await cta.click();

    expect(await popup).toBeNull();
    expect(await location()).toBe(before);
    expect(context.pages()).toHaveLength(1);
  });

  /* Dark and the custom layout arrive separately, so an incomplete set has to
     stay usable — and recover when a combination that has a render is chosen. */
  test.describe("partial availability", () => {
    test.skip(missingCombos.length === 0, "every combination has a render");

    test("a missing combination clears the email, and returning loads it again", async ({
      page,
    }) => {
      const available = availableCombos[0]!;
      const missing = missingCombos[0]!;

      await ready(page);
      await chooseWidth(page, "mobile");
      await showing(page, available);
      await expect(frame(page)).toHaveAttribute("src", available.source);
      await expect(message(page)).toBeHidden();

      await showing(page, missing);
      await expect(message(page)).toBeVisible();
      await expect(message(page)).toHaveText(labels.unavailable);
      await expect(frame(page)).toBeHidden();
      expect(await frame(page).evaluate((node) => node.hasAttribute("src"))).toBe(false);

      /* The settings and the focus the visitor left behind survive the swap. */
      await expect(stage(page)).toHaveAttribute("data-ef-width", "mobile");
      await expect(page.locator(`[data-ef-mode][value="${missing.mode}"]`)).toBeFocused();

      await showing(page, available);
      await expect(message(page)).toBeHidden();
      await expect(frame(page)).toBeVisible();
      await expect(frame(page)).toHaveAttribute("src", available.source);
      await expect(stage(page)).toHaveAttribute("data-ef-width", "mobile");
    });

    test("a missing default still lets an available combination load", async ({ page }) => {
      const rescue = availableCombos.find((entry) => entry.version.id !== versions[0]!.id);
      test.skip(!rescue, "no render outside the default version");

      /*
       * The default combination does have a render, so its path is blanked in
       * the data rows before the module reads them. `document` is the observed
       * node because an init script runs before `documentElement` exists.
       */
      await page.addInitScript((mode) => {
        new MutationObserver((_records, observer) => {
          const row = document.querySelector("[data-ef-renders] li");
          if (!row) return;
          row.setAttribute(`data-${mode}`, "");
          observer.disconnect();
        }).observe(document, { childList: true, subtree: true });
      }, showcase.defaults.mode);

      await ready(page);
      const row = page.locator("[data-ef-renders] li").first();
      expect(await row.getAttribute(`data-${showcase.defaults.mode}`), "fixture did not run").toBe(
        "",
      );

      await expect(message(page)).toBeVisible();
      await expect(frame(page)).toBeHidden();

      await showing(page, rescue!);
      await expect(message(page)).toBeHidden();
      await expect(frame(page)).toBeVisible();
      await expect(frame(page)).toHaveAttribute("src", rescue!.source);
    });
  });
});

/*
 * Frozen URLs. QA emails that have already been sent fetch these ten files from
 * the live site, so they must keep resolving wherever the showcase's own assets
 * move; six of them are no longer used by any committed render.
 */
const SENT_QA_ASSETS = [
  "/email-foundry/assets/white-label/footer-logo.png",
  "/email-foundry/assets/white-label/logo.png",
  "/email-foundry/assets/white-label/rewards-program-logo.png",
  "/email-foundry/assets/white-label/icons/icon-cabin-bag.png",
  "/email-foundry/assets/white-label/icons/icon-checked-bag.png",
  "/email-foundry/assets/white-label/icons/icon-clock-closes.png",
  "/email-foundry/assets/white-label/icons/icon-clock-status.png",
  "/email-foundry/assets/white-label/icons/icon-personal-item.png",
  "/email-foundry/assets/white-label/icons/icon-priority.png",
  "/email-foundry/assets/white-label/icons/icon-seat.png",
];

test("the asset URLs that sent QA emails already fetch still resolve", async ({ request }) => {
  for (const path of SENT_QA_ASSETS) {
    expect((await request.get(path)).status(), path).toBe(200);
  }
});

test("every image in a committed render loads", async ({ page }) => {
  test.skip(!hasRenders, "no email renders are committed under public/ yet");

  for (const combo of availableCombos) {
    await page.goto(combo.source);
    expect(await page.locator("img").count(), combo.source).toBeGreaterThan(0);

    const broken = await page
      .locator("img")
      .evaluateAll((nodes) =>
        nodes
          .filter((node) => !(node as HTMLImageElement).naturalWidth)
          .map((node) => node.getAttribute("src")),
      );
    expect(broken, combo.source).toEqual([]);
  }
});

/* Asserted against the data, not the page: an absent link renders nothing. */
test("the Email Foundry card keeps its repository placeholder non-interactive", async () => {
  const project = work.projects.find((entry) => entry.id === "email-foundry")!;
  const repository = project.links!.find((link) => link.label === "GitHub")!;

  expect(repository.href, "no repository destination has been confirmed").toBeUndefined();
  expect(repository.provisional).toBe(true);
});
